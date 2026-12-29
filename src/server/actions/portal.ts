"use server";

import { revalidatePath } from "next/cache";
import { nanoid } from "nanoid";
import { z } from "zod";
import type { Locale } from "@/i18n/routing";
import { INDONESIAN_PHONE_REGEX, normalizeIndonesianPhone } from "@/lib/schemas/auth";
import {
  BusinessSettingsSchema,
  ClassFormatSchema,
  DeliveryModeSchema,
  ProgramCategorySchema,
} from "@/lib/schemas/catalog";
import { type ActionResult, LocaleSchema } from "@/lib/schemas/common";
import {
  AttendanceStatusSchema,
  CreateChildInputSchema,
  SkillScoresSchema,
  type StudentProfile,
  TutorAvailabilityBlockSchema,
} from "@/lib/schemas/portal";
import { canUserAccessStudent } from "../auth/authorize";
import { getCurrentUser } from "../auth/session";
import { redisKeys } from "../keys";
import { getRedis } from "../redis";
import {
  addRescheduleRequest,
  getAllAnnouncements,
  getEnrollmentById,
  getProgressByStudent,
  getStudentById,
  recordAttendance,
  saveAnnouncements,
  saveBusinessSettings,
  saveTutorAvailability,
  upsertClass,
  upsertEnrollment,
  upsertProgram,
  upsertStudentProfile,
  upsertStudentProgress,
  upsertTutor,
  upsertUser,
} from "../repositories";

function getLocale(raw: unknown): Locale {
  if (
    typeof raw === "object" &&
    raw !== null &&
    "locale" in raw &&
    (raw as { locale?: unknown }).locale === "en"
  ) {
    return "en";
  }
  return "id";
}

export async function createChildProfileAction(
  rawInput: unknown,
): Promise<ActionResult<StudentProfile>> {
  const locale = getLocale(rawInput);
  const user = await getCurrentUser();
  if (!user || user.role !== "parent") {
    return {
      ok: false,
      error: {
        code: "FORBIDDEN",
        message:
          locale === "en"
            ? "Only Parent accounts can add child profiles."
            : "Hanya akun Orang Tua yang dapat menambahkan profil anak.",
      },
    };
  }

  const parsed = CreateChildInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message:
          locale === "en"
            ? "Please complete child's name, birth date, and school level."
            : "Mohon lengkapi nama anak, tanggal lahir, dan jenjang sekolah.",
      },
    };
  }

  const child = await upsertStudentProfile({
    id: `stu-${nanoid(8)}`,
    parentUserId: user.id,
    userId: null,
    name: parsed.data.name,
    birthDate: parsed.data.birthDate,
    schoolLevel: parsed.data.schoolLevel,
    languagesOfInterest: parsed.data.languagesOfInterest,
    notes: parsed.data.notes,
    createdAt: Date.now(),
  });

  revalidatePath(`/${locale}/portal/anak`);
  revalidatePath(`/${locale}/portal`);
  return { ok: true, data: child };
}

const RescheduleActionSchema = z.object({
  studentId: z.string().min(1),
  classId: z.string().min(1),
  requestedSlotNote: z.string().trim().min(3).max(200),
  reason: z.string().trim().min(3).max(400),
  locale: LocaleSchema,
});

export async function requestRescheduleAction(
  rawInput: unknown,
): Promise<ActionResult<{ id: string }>> {
  const locale = getLocale(rawInput);
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: { code: "UNAUTHORIZED", message: "Unauthorized" } };
  }

  const parsed = RescheduleActionSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message:
          locale === "en"
            ? "Please specify your preferred new slot and reason."
            : "Mohon isi usulan jadwal baru dan alasan perubahan.",
      },
    };
  }

  const student = await getStudentById(parsed.data.studentId);
  if (!student || !canUserAccessStudent(user, student)) {
    return { ok: false, error: { code: "FORBIDDEN", message: "Forbidden" } };
  }

  const created = await addRescheduleRequest({
    id: `rsch-${nanoid(8)}`,
    requesterUserId: user.id,
    studentId: student.id,
    classId: parsed.data.classId,
    requestedSlotNote: parsed.data.requestedSlotNote,
    reason: parsed.data.reason,
    status: "PENDING",
    createdAt: Date.now(),
  });

  revalidatePath(`/${locale}/portal/jadwal`);
  return { ok: true, data: { id: created.id } };
}

const EnrollmentActionSchema = z.object({
  enrollmentId: z.string().min(1),
  status: z.enum(["ACTIVE", "PAUSED", "CANCELLED"]),
  locale: LocaleSchema,
});

export async function updateOwnEnrollmentStatusAction(
  rawInput: unknown,
): Promise<ActionResult<{ status: string }>> {
  const locale = getLocale(rawInput);
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: { code: "UNAUTHORIZED", message: "Unauthorized" } };
  }

  const parsed = EnrollmentActionSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid input" } };
  }

  const enrollment = await getEnrollmentById(parsed.data.enrollmentId);
  if (!enrollment || (enrollment.payerUserId !== user.id && user.role !== "admin")) {
    return { ok: false, error: { code: "FORBIDDEN", message: "Forbidden" } };
  }

  await upsertEnrollment({
    ...enrollment,
    status: parsed.data.status,
    updatedAt: Date.now(),
  });

  revalidatePath(`/${locale}/portal/langganan`);
  return { ok: true, data: { status: parsed.data.status } };
}

const UpdateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, ""))
    .refine((v) => INDONESIAN_PHONE_REGEX.test(v))
    .transform(normalizeIndonesianPhone),
  preferredLocale: LocaleSchema,
  locale: LocaleSchema,
});

export async function updateProfileAction(
  rawInput: unknown,
): Promise<ActionResult<{ name: string; preferredLocale: Locale }>> {
  const locale = getLocale(rawInput);
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: { code: "UNAUTHORIZED", message: "Unauthorized" } };
  }

  const parsed = UpdateProfileSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message:
          locale === "en"
            ? "Please enter a valid name and Indonesian WhatsApp number."
            : "Mohon masukkan nama dan nomor WhatsApp Indonesia yang valid.",
      },
    };
  }

  const updated = await upsertUser({
    ...user,
    name: parsed.data.name,
    phone: parsed.data.phone,
    preferredLocale: parsed.data.preferredLocale,
  });

  revalidatePath(`/${locale}/portal/profil`);
  return { ok: true, data: { name: updated.name, preferredLocale: updated.preferredLocale } };
}

// --- TUTOR ACTIONS ---

const TutorSessionFeedbackSchema = z.object({
  sessionId: z.string().min(1),
  classId: z.string().min(1),
  studentId: z.string().min(1),
  programId: z.string().min(1),
  programSlug: z.string().min(1),
  attendanceStatus: AttendanceStatusSchema,
  topic: z.string().trim().min(2).max(200),
  homework: z.string().trim().max(250).default(""),
  comment: z.string().trim().min(3).max(500),
  levelProgressPercent: z.number().int().min(0).max(100),
  skills: SkillScoresSchema,
  locale: LocaleSchema,
});

export async function recordTutorSessionFeedbackAction(
  rawInput: unknown,
): Promise<ActionResult<{ saved: true }>> {
  const locale = getLocale(rawInput);
  const user = await getCurrentUser();
  if (!user || (user.role !== "tutor" && user.role !== "admin")) {
    return { ok: false, error: { code: "FORBIDDEN", message: "Tutor access required." } };
  }

  const parsed = TutorSessionFeedbackSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message:
          locale === "en"
            ? "Please fill in topic, comment, and valid skill scores (0–100)."
            : "Mohon isi topik, catatan sesi, dan skor keahlian (0–100).",
      },
    };
  }

  const data = parsed.data;
  const now = Date.now();
  const todayIso = new Date().toISOString().slice(0, 10);

  await recordAttendance({
    id: `att-${nanoid(8)}`,
    sessionId: data.sessionId,
    classId: data.classId,
    studentId: data.studentId,
    dateIso: todayIso,
    status: data.attendanceStatus,
    note: data.comment,
    tutorId: user.id,
    createdAt: now,
  });

  const existingList = await getProgressByStudent(data.studentId);
  const existing = existingList.find((p) => p.programId === data.programId);

  await upsertStudentProgress({
    studentId: data.studentId,
    programId: data.programId,
    programSlug: data.programSlug,
    currentLevel: existing?.currentLevel ?? "HSK 3",
    targetLevel: existing?.targetLevel ?? "HSK 4",
    levelProgressPercent: data.levelProgressPercent,
    skills: data.skills,
    notes: [
      {
        id: `note-${nanoid(8)}`,
        dateIso: todayIso,
        tutorName: user.name,
        topic: data.topic,
        homework: data.homework,
        comment: data.comment,
      },
      ...(existing?.notes ?? []),
    ],
    tutorSummary: data.comment,
    nextMonthGoal: existing?.nextMonthGoal ?? "",
    lastUpdated: now,
  });

  revalidatePath(`/${locale}/tutor`);
  revalidatePath(`/${locale}/portal/progres`);
  return { ok: true, data: { saved: true } };
}

const SaveTutorAvailSchema = z.object({
  blocks: z.array(TutorAvailabilityBlockSchema),
  locale: LocaleSchema,
});

export async function saveTutorAvailabilityAction(
  rawInput: unknown,
): Promise<ActionResult<{ count: number }>> {
  const locale = getLocale(rawInput);
  const user = await getCurrentUser();
  if (!user || (user.role !== "tutor" && user.role !== "admin")) {
    return { ok: false, error: { code: "FORBIDDEN", message: "Tutor access required." } };
  }

  const parsed = SaveTutorAvailSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: { code: "VALIDATION_ERROR", message: "Invalid availability blocks" },
    };
  }

  await saveTutorAvailability({
    tutorId: user.id,
    blocks: parsed.data.blocks,
    updatedAt: Date.now(),
  });

  revalidatePath(`/${locale}/tutor/ketersediaan`);
  return { ok: true, data: { count: parsed.data.blocks.length } };
}

// --- ADMIN CRUD ACTIONS ---

const AdminProgramInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[a-z0-9-]+$/),
  category: ProgramCategorySchema,
  flagEmoji: z.string().trim().min(1).max(8),
  nameId: z.string().trim().min(2).max(100),
  nameEn: z.string().trim().min(2).max(100),
  descId: z.string().trim().min(5).max(300),
  descEn: z.string().trim().min(5).max(300),
  levelsCsv: z.string().trim().min(2),
  locale: LocaleSchema,
});

export async function adminCreateProgramAction(
  rawInput: unknown,
): Promise<ActionResult<{ slug: string }>> {
  const locale = getLocale(rawInput);
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return { ok: false, error: { code: "FORBIDDEN", message: "Admin access required." } };
  }

  const parsed = AdminProgramInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Check program fields (slug must be lowercase a-z, 0-9, -).",
      },
    };
  }

  const d = parsed.data;
  const levels = d.levelsCsv
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  await upsertProgram({
    id: `prog-${d.slug}`,
    slug: d.slug,
    category: d.category,
    languageCode: d.category === "language" ? d.slug.slice(0, 2) : null,
    flagEmoji: d.flagEmoji,
    name: { id: d.nameId, en: d.nameEn },
    shortDescription: { id: d.descId, en: d.descEn },
    description: { id: d.descId, en: d.descEn },
    levels: levels.length > 0 ? levels : ["Level 1"],
    examPrep: [],
    subjects: d.category === "bimbel" ? levels : [],
    formats: ["private", "semi_private", "group"],
    deliveryModes: ["online", "offline", "hybrid"],
    ageGroups: ["kids", "teens", "adults"],
    sortOrder: 50,
    active: true,
  });

  revalidatePath(`/${locale}/admin/program`);
  revalidatePath(`/${locale}/program`);
  return { ok: true, data: { slug: d.slug } };
}

const AdminClassInputSchema = z.object({
  programId: z.string().min(1),
  programSlug: z.string().min(1),
  level: z.string().trim().min(2).max(60),
  format: ClassFormatSchema,
  delivery: DeliveryModeSchema,
  tutorId: z.string().min(1),
  branchId: z.string().nullable(),
  capacity: z.number().int().min(1).max(30),
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  locale: LocaleSchema,
});

export async function adminCreateClassAction(
  rawInput: unknown,
): Promise<ActionResult<{ id: string }>> {
  const locale = getLocale(rawInput);
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return { ok: false, error: { code: "FORBIDDEN", message: "Admin access required." } };
  }

  const parsed = AdminClassInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: { code: "VALIDATION_ERROR", message: "Check class fields and HH:mm times." },
    };
  }

  const d = parsed.data;
  const created = await upsertClass({
    id: `cls-${nanoid(8)}`,
    programId: d.programId,
    programSlug: d.programSlug,
    level: d.level,
    format: d.format,
    delivery: d.delivery,
    tutorId: d.tutorId,
    branchId: d.delivery === "online" ? null : d.branchId,
    capacity: d.capacity,
    seatsTaken: 0,
    dayOfWeek: d.dayOfWeek,
    startTime: d.startTime,
    endTime: d.endTime,
    startDate: new Date().toISOString().slice(0, 10),
    status: "open",
  });

  revalidatePath(`/${locale}/admin/kelas`);
  revalidatePath(`/${locale}/jadwal`);
  return { ok: true, data: { id: created.id } };
}

const AdminTutorInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(100),
  bioId: z.string().trim().min(5).max(400),
  bioEn: z.string().trim().min(5).max(400),
  languagesCsv: z.string().trim().min(2),
  certificationsCsv: z.string().trim().default(""),
  isNativeSpeaker: z.boolean(),
  experienceYears: z.number().int().min(0).max(50),
  locale: LocaleSchema,
});

export async function adminCreateTutorAction(
  rawInput: unknown,
): Promise<ActionResult<{ slug: string }>> {
  const locale = getLocale(rawInput);
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return { ok: false, error: { code: "FORBIDDEN", message: "Admin access required." } };
  }

  const parsed = AdminTutorInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: { code: "VALIDATION_ERROR", message: "Check tutor fields." } };
  }

  const d = parsed.data;
  await upsertTutor({
    id: `tutor-${d.slug}`,
    slug: d.slug,
    name: d.name,
    bio: { id: d.bioId, en: d.bioEn },
    languages: d.languagesCsv
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    certifications: d.certificationsCsv
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    isNativeSpeaker: d.isNativeSpeaker,
    experienceYears: d.experienceYears,
    photoUrl: "/placeholder-tutor.svg",
    active: true,
  });

  revalidatePath(`/${locale}/admin/pengajar`);
  revalidatePath(`/${locale}/pengajar`);
  return { ok: true, data: { slug: d.slug } };
}

const AdminAnnouncementSchema = z.object({
  titleId: z.string().trim().min(3).max(120),
  titleEn: z.string().trim().min(3).max(120),
  bodyId: z.string().trim().min(5).max(500),
  bodyEn: z.string().trim().min(5).max(500),
  locale: LocaleSchema,
});

export async function adminAddAnnouncementAction(
  rawInput: unknown,
): Promise<ActionResult<{ id: string }>> {
  const locale = getLocale(rawInput);
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return { ok: false, error: { code: "FORBIDDEN", message: "Admin access required." } };
  }

  const parsed = AdminAnnouncementSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: { code: "VALIDATION_ERROR", message: "Fill in both ID & EN announcement fields." },
    };
  }

  const existing = await getAllAnnouncements();
  const id = `ann-${nanoid(8)}`;
  await saveAnnouncements([
    {
      id,
      title: { id: parsed.data.titleId, en: parsed.data.titleEn },
      body: { id: parsed.data.bodyId, en: parsed.data.bodyEn },
      active: true,
      createdAt: Date.now(),
    },
    ...existing,
  ]);

  revalidatePath(`/${locale}/admin/konten`);
  revalidatePath(`/${locale}/portal`);
  return { ok: true, data: { id } };
}

export async function adminSaveBusinessSettingsAction(
  rawInput: unknown,
): Promise<ActionResult<{ saved: true }>> {
  const locale = getLocale(rawInput);
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return { ok: false, error: { code: "FORBIDDEN", message: "Admin access required." } };
  }

  const parsed = BusinessSettingsSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: { code: "VALIDATION_ERROR", message: "Invalid business settings values." },
    };
  }

  await saveBusinessSettings(parsed.data);
  revalidatePath(`/${locale}/admin/pengaturan`);
  revalidatePath(`/${locale}/harga`);
  return { ok: true, data: { saved: true } };
}

export async function requestAccountDeletionAction(
  rawInput: unknown,
): Promise<ActionResult<{ requestId: string }>> {
  const locale = getLocale(rawInput);
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      error: {
        code: "UNAUTHORIZED",
        message: locale === "en" ? "Please log in first." : "Silakan masuk terlebih dahulu.",
      },
    };
  }

  const requestId = `del-${nanoid(8)}`;
  const redis = getRedis();
  const existingRaw = await redis.get<Array<Record<string, unknown>>>(redisKeys.deletionRequests());
  const existing = Array.isArray(existingRaw) ? existingRaw : [];
  await redis.set(redisKeys.deletionRequests(), [
    {
      id: requestId,
      userId: user.id,
      email: user.email,
      requestedAt: new Date().toISOString(),
      status: "PENDING_VERIFICATION",
    },
    ...existing,
  ]);

  return { ok: true, data: { requestId } };
}
