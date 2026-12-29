import { nanoid } from "nanoid";
import { formatJakartaDateTime } from "@/lib/format";
import { buildTrialIcsContent } from "@/lib/ics";
import type { BookTrialInput, TrialBooking, TrialStatus } from "@/lib/schemas/booking";
import type { ClassSchedule } from "@/lib/schemas/catalog";
import { type ActionResult, getLocalizedText } from "@/lib/schemas/common";
import { checkRateLimit } from "../auth/rate-limit";
import { redisKeys } from "../keys";
import { getRedis } from "../redis";
import { getAllBranches } from "../repositories/branches";
import { getClassById, getClassesByProgram } from "../repositories/classes";
import { getProgramBySlug } from "../repositories/programs";
import {
  createTrialBooking,
  getAllTrialBookings,
  getTrialBookingById,
  updateTrialBooking,
} from "../repositories/trials";
import { sendTrialConfirmationEmail, sendTrialReminderEmail } from "./email";

export interface PrivateTrialSlotOption {
  iso: string;
  dateLabelId: string;
  dateLabelEn: string;
  timeWib: string;
}

/**
 * Generates bookable WIB private/trial time slots for the next 14 days (Mon–Sat, 10:00 / 15:00 / 19:00 WIB).
 */
export function generatePrivateTrialSlots(baseDate: Date = new Date()): PrivateTrialSlotOption[] {
  const slots: PrivateTrialSlotOption[] = [];
  const wibHours = [10, 15, 19]; // 10:00, 15:00, 19:00 WIB (UTC+7 => 03:00, 08:00, 12:00 UTC)

  for (let offset = 1; offset <= 14; offset += 1) {
    const day = new Date(
      Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth(), baseDate.getUTCDate() + offset),
    );
    const weekday = day.getUTCDay();
    if (weekday === 0) continue; // Skip Sunday

    for (const wibHour of wibHours) {
      const utcHour = wibHour - 7;
      const slotDate = new Date(
        Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), utcHour, 0, 0),
      );
      const timeWib = `${String(wibHour).padStart(2, "0")}:00 WIB`;
      slots.push({
        iso: slotDate.toISOString(),
        dateLabelId: formatJakartaDateTime(slotDate, "id"),
        dateLabelEn: formatJakartaDateTime(slotDate, "en"),
        timeWib,
      });
    }
  }

  return slots;
}

function computeNextClassOccurrenceIso(cls: ClassSchedule): string {
  const [hourStr, minStr] = cls.startTime.split(":");
  const wibHour = Number(hourStr ?? "19");
  const wibMin = Number(minStr ?? "0");
  const now = new Date();

  for (let offset = 1; offset <= 14; offset += 1) {
    const candidate = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + offset,
        wibHour - 7,
        wibMin,
        0,
      ),
    );
    // Shift +7h to check WIB day of week
    const wibView = new Date(candidate.getTime() + 7 * 60 * 60 * 1000);
    if (wibView.getUTCDay() === cls.dayOfWeek) {
      return candidate.toISOString();
    }
  }

  return new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
}

export interface BookTrialResultData {
  trial: TrialBooking;
  programName: string;
  scheduleLabel: string;
  icsDownloadPath: string;
}

export async function bookTrial(
  input: BookTrialInput,
  options: { clientIp: string; userId?: string | null; bypassRateLimit?: boolean },
): Promise<ActionResult<BookTrialResultData>> {
  if (!options.bypassRateLimit) {
    const rl = await checkRateLimit("booking", options.clientIp, 10, 60 * 60);
    if (!rl.allowed) {
      return {
        ok: false,
        error: {
          code: "RATE_LIMITED",
          message:
            input.locale === "en"
              ? "Too many booking attempts. Please try again shortly or reach us via WhatsApp."
              : "Terlalu banyak percobaan pemesanan. Silakan coba beberapa saat lagi atau hubungi WhatsApp kami.",
        },
      };
    }
  }

  const program = await getProgramBySlug(input.programSlug);
  if (!program) {
    return {
      ok: false,
      error: {
        code: "PROGRAM_NOT_FOUND",
        message:
          input.locale === "en" ? "Selected program was not found." : "Program tidak ditemukan.",
      },
    };
  }

  const trialId = `trl-${nanoid(10)}`;
  const redis = getRedis();
  let scheduledAtIso: string;
  let resolvedBranchId = input.branchId;
  let resolvedTutorId = input.tutorId;

  if (input.format === "group" && input.classId) {
    const cls = await getClassById(input.classId);
    if (!cls || cls.status === "closed") {
      return {
        ok: false,
        error: {
          code: "CLASS_NOT_FOUND",
          message:
            input.locale === "en"
              ? "Selected class is no longer available."
              : "Kelas yang dipilih tidak lagi tersedia.",
        },
      };
    }

    // Atomic capacity-checked seat reservation (prevents overbooking under concurrency!)
    const reservedSeats = await redis.reserveSeatAtomic(redisKeys.classSeats(cls.id), cls.capacity);
    if (reservedSeats < 0) {
      const alternatives = (await getClassesByProgram(program.id)).filter(
        (alt) => alt.id !== cls.id && alt.seatsTaken < alt.capacity,
      );
      const altNote =
        alternatives.length > 0
          ? input.locale === "en"
            ? ` ${alternatives.length} alternative schedule(s) are available.`
            : ` Tersedia ${alternatives.length} jadwal alternatif lainnya.`
          : "";
      return {
        ok: false,
        error: {
          code: "CLASS_FULL",
          message:
            (input.locale === "en"
              ? "Sorry, this group class just filled up."
              : "Maaf, kuota kelas grup ini baru saja penuh.") + altNote,
        },
      };
    }

    scheduledAtIso = computeNextClassOccurrenceIso(cls);
    resolvedBranchId = cls.branchId;
    resolvedTutorId = cls.tutorId;
  } else {
    const slotIso = input.preferredSlotIso;
    if (!slotIso) {
      return {
        ok: false,
        error: {
          code: "SLOT_REQUIRED",
          message:
            input.locale === "en"
              ? "Please pick a preferred trial time slot."
              : "Mohon pilih jadwal waktu trial.",
        },
      };
    }

    const resourceId = input.tutorId ?? `program-${program.slug}`;
    // Atomic NX hold + permanent booking marker prevents double-booking same tutor/slot
    const holdKey = redisKeys.slotHold(resourceId, slotIso);
    const bookedKey = redisKeys.slotBooked(resourceId, slotIso);

    const holdOk = await redis.set(holdKey, trialId, { nx: true, ex: 600 });
    const bookedOk = holdOk ? await redis.set(bookedKey, trialId, { nx: true }) : null;

    if (!holdOk || !bookedOk) {
      if (holdOk && !bookedOk) {
        await redis.del(holdKey);
      }
      return {
        ok: false,
        error: {
          code: "SLOT_TAKEN",
          message:
            input.locale === "en"
              ? "That time slot was just reserved by another learner. Please select another available slot."
              : "Slot waktu tersebut baru saja dipesan peserta lain. Silakan pilih jadwal lain yang tersedia.",
        },
      };
    }

    scheduledAtIso = slotIso;
  }

  const now = Date.now();
  const trial = await createTrialBooking({
    id: trialId,
    userId: options.userId ?? null,
    programId: program.id,
    programSlug: program.slug,
    level: input.level,
    format: input.format,
    delivery: input.delivery,
    branchId: resolvedBranchId,
    classId: input.classId,
    tutorId: resolvedTutorId,
    scheduledAtIso,
    learnerType: input.learnerType,
    studentName: input.studentName,
    studentAge: input.studentAge,
    learningGoal: input.learningGoal,
    contactName: input.contactName,
    contactEmail: input.contactEmail,
    contactPhone: input.contactPhone,
    status: "NEW",
    source: input.source,
    locale: input.locale,
    reminder24hSentAt: null,
    reminder2hSentAt: null,
    adminNote: "",
    createdAt: now,
    updatedAt: now,
  });

  const programName = getLocalizedText(program.name, input.locale);
  const scheduleLabel = formatJakartaDateTime(new Date(scheduledAtIso), input.locale);
  const branches = await getAllBranches();
  const branch = resolvedBranchId ? branches.find((b) => b.id === resolvedBranchId) : null;
  const location = branch ? branch.address : "Online (Zoom / Google Meet)";

  const icsContent = buildTrialIcsContent({
    trialId: trial.id,
    title: `CourseLab Trial: ${programName} (${trial.level})`,
    description: `Student: ${trial.studentName} | Booking Ref: ${trial.id}`,
    location,
    startDate: new Date(scheduledAtIso),
  });

  await sendTrialConfirmationEmail({
    to: trial.contactEmail,
    contactName: trial.contactName,
    studentName: trial.studentName,
    programName,
    level: trial.level,
    scheduleLabel,
    trialId: trial.id,
    locale: trial.locale,
    icsContent,
  });

  return {
    ok: true,
    data: {
      trial,
      programName,
      scheduleLabel,
      icsDownloadPath: `/api/trials/${trial.id}/ics`,
    },
  };
}

export async function updateTrialPipelineStatus(params: {
  trialId: string;
  status: TrialStatus;
  adminNote?: string;
}): Promise<ActionResult<TrialBooking>> {
  const existing = await getTrialBookingById(params.trialId);
  if (!existing) {
    return {
      ok: false,
      error: { code: "TRIAL_NOT_FOUND", message: "Trial booking not found." },
    };
  }

  // If a group trial is moved to LOST from an active state, release its reserved seat atomically.
  if (existing.classId && existing.status !== "LOST" && params.status === "LOST") {
    await getRedis().releaseSeatAtomic(redisKeys.classSeats(existing.classId));
  }

  const updated = await updateTrialBooking(
    {
      ...existing,
      status: params.status,
      adminNote: params.adminNote ?? existing.adminNote,
      updatedAt: Date.now(),
    },
    existing.status,
  );

  return { ok: true, data: updated };
}

export async function dispatchTrialReminders(nowMs: number = Date.now()): Promise<{
  sent24h: number;
  sent2h: number;
}> {
  const allTrials = await getAllTrialBookings();
  let sent24h = 0;
  let sent2h = 0;

  for (const trial of allTrials) {
    if (trial.status !== "NEW" && trial.status !== "CONFIRMED") continue;
    const startMs = new Date(trial.scheduledAtIso).getTime();
    const diffHours = (startMs - nowMs) / (1000 * 60 * 60);

    if (diffHours <= 0) continue;

    const program = await getProgramBySlug(trial.programSlug);
    const programName = program ? getLocalizedText(program.name, trial.locale) : trial.programSlug;
    const scheduleLabel = formatJakartaDateTime(new Date(trial.scheduledAtIso), trial.locale);

    if (diffHours <= 24 && diffHours > 2 && !trial.reminder24hSentAt) {
      await sendTrialReminderEmail({
        to: trial.contactEmail,
        contactName: trial.contactName,
        studentName: trial.studentName,
        programName,
        scheduleLabel,
        windowLabel: "24h",
        locale: trial.locale,
      });
      await updateTrialBooking({
        ...trial,
        reminder24hSentAt: nowMs,
        updatedAt: nowMs,
      });
      sent24h += 1;
    } else if (diffHours <= 2 && !trial.reminder2hSentAt) {
      await sendTrialReminderEmail({
        to: trial.contactEmail,
        contactName: trial.contactName,
        studentName: trial.studentName,
        programName,
        scheduleLabel,
        windowLabel: "2h",
        locale: trial.locale,
      });
      await updateTrialBooking({
        ...trial,
        reminder2hSentAt: nowMs,
        updatedAt: nowMs,
      });
      sent2h += 1;
    }
  }

  return { sent24h, sent2h };
}
