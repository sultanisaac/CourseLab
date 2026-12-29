import { beforeEach, describe, expect, it } from "vitest";
import { buildTrialIcsContent } from "@/lib/ics";
import { resetDevSeedStateForTesting } from "@/server/bootstrap";
import { InMemoryRedisStore, setRedisForTesting } from "@/server/redis";
import { getClassById, upsertClass } from "@/server/repositories/classes";
import { getTrialBookingById } from "@/server/repositories/trials";
import {
  bookTrial,
  dispatchTrialReminders,
  generatePrivateTrialSlots,
  updateTrialPipelineStatus,
} from "@/server/services/booking";
import { evaluatePlacementQuiz } from "@/server/services/placement";

describe("Phase 4 atomic booking, concurrency, ICS, and placement tests", () => {
  beforeEach(() => {
    setRedisForTesting(new InMemoryRedisStore(), true);
    resetDevSeedStateForTesting();
    delete process.env.RESEND_API_KEY;
  });

  it("prevents overbooking when 5 concurrent bookings race for the last 1 seat in a group class (§14)", async () => {
    // Seed a group class with capacity 10 and 9 seats already taken (only 1 seat left!)
    await upsertClass({
      id: "cls-almost-full",
      programId: "prog-mandarin",
      programSlug: "mandarin",
      level: "HSK 1",
      format: "group",
      delivery: "online",
      tutorId: "tutor-mei-lin",
      branchId: null,
      capacity: 10,
      seatsTaken: 9,
      dayOfWeek: 6,
      startTime: "09:00",
      endTime: "10:30",
      startDate: "2027-01-09",
      status: "open",
    });

    // Fire 5 concurrent bookings simultaneously
    const attempts = await Promise.all(
      Array.from({ length: 5 }, (_, idx) =>
        bookTrial(
          {
            programSlug: "mandarin",
            level: "HSK 1",
            format: "group",
            delivery: "online",
            branchId: null,
            classId: "cls-almost-full",
            tutorId: "tutor-mei-lin",
            preferredSlotIso: null,
            learnerType: "self",
            studentName: `Learner ${idx + 1}`,
            studentAge: 22,
            learningGoal: "HSK 1",
            contactName: `Learner ${idx + 1}`,
            contactEmail: `learner${idx + 1}@example.com`,
            contactPhone: `+62812000000${idx}`,
            consent: true,
            source: "concurrency-test",
            locale: "en",
          },
          { clientIp: `10.0.0.${idx + 1}`, bypassRateLimit: true },
        ),
      ),
    );

    const successes = attempts.filter((r) => r.ok);
    const fullRejections = attempts.filter((r) => !r.ok && r.error.code === "CLASS_FULL");

    expect(successes).toHaveLength(1);
    expect(fullRejections).toHaveLength(4);

    const updatedClass = await getClassById("cls-almost-full");
    expect(updatedClass?.seatsTaken).toBe(10);

    // If admin marks that winning trial as LOST, the seat is released atomically
    const winning = successes[0];
    if (winning?.ok) {
      const updatedTrial = await updateTrialPipelineStatus({
        trialId: winning.data.trial.id,
        status: "LOST",
        adminNote: "Cancelled by learner",
      });
      expect(updatedTrial.ok).toBe(true);
      const afterRelease = await getClassById("cls-almost-full");
      expect(afterRelease?.seatsTaken).toBe(9);
    }
  });

  it("prevents double-booking of the exact same private trial slot concurrently", async () => {
    const slots = generatePrivateTrialSlots();
    const targetSlot = slots[0]?.iso ?? new Date(Date.now() + 86_400_000).toISOString();

    const [first, second] = await Promise.all([
      bookTrial(
        {
          programSlug: "japanese",
          level: "JLPT N5",
          format: "private",
          delivery: "online",
          branchId: null,
          classId: null,
          tutorId: "tutor-kenji-sato",
          preferredSlotIso: targetSlot,
          learnerType: "self",
          studentName: "Raka",
          studentAge: 25,
          learningGoal: "JLPT N5",
          contactName: "Raka",
          contactEmail: "raka@example.com",
          contactPhone: "+6281211112222",
          consent: true,
          source: "test",
          locale: "id",
        },
        { clientIp: "10.0.1.1", bypassRateLimit: true },
      ),
      bookTrial(
        {
          programSlug: "japanese",
          level: "JLPT N5",
          format: "private",
          delivery: "online",
          branchId: null,
          classId: null,
          tutorId: "tutor-kenji-sato",
          preferredSlotIso: targetSlot,
          learnerType: "self",
          studentName: "Sinta",
          studentAge: 24,
          learningGoal: "JLPT N5",
          contactName: "Sinta",
          contactEmail: "sinta@example.com",
          contactPhone: "+6281233334444",
          consent: true,
          source: "test",
          locale: "id",
        },
        { clientIp: "10.0.1.2", bypassRateLimit: true },
      ),
    ]);

    const okCount = [first, second].filter((r) => r.ok).length;
    const slotTakenCount = [first, second].filter(
      (r) => !r.ok && r.error.code === "SLOT_TAKEN",
    ).length;

    expect(okCount).toBe(1);
    expect(slotTakenCount).toBe(1);
  });

  it("generates valid RFC 5545 .ics calendar invites and dispatches reminders idempotently", async () => {
    const start = new Date(Date.now() + 10 * 60 * 60 * 1000); // 10 hours from now (inside 24h window)
    const ics = buildTrialIcsContent({
      trialId: "trl-ics-test",
      title: "CourseLab Trial: Mandarin",
      description: "Booking Ref: trl-ics-test",
      location: "Online (Zoom)",
      startDate: start,
    });

    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("UID:trl-ics-test@courselab.id");
    expect(ics).toContain("END:VCALENDAR");

    const booked = await bookTrial(
      {
        programSlug: "english",
        level: "CEFR B1",
        format: "private",
        delivery: "online",
        branchId: null,
        classId: null,
        tutorId: "tutor-daniel-pratama",
        preferredSlotIso: start.toISOString(),
        learnerType: "self",
        studentName: "Dina",
        studentAge: 27,
        learningGoal: "IELTS",
        contactName: "Dina",
        contactEmail: "dina@example.com",
        contactPhone: "+6281255556666",
        consent: true,
        source: "test",
        locale: "en",
      },
      { clientIp: "10.0.2.1", bypassRateLimit: true },
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;

    const run1 = await dispatchTrialReminders();
    expect(run1.sent24h).toBe(1);

    // Second run is idempotent — does not resend 24h reminder
    const run2 = await dispatchTrialReminders();
    expect(run2.sent24h).toBe(0);

    const reloaded = await getTrialBookingById(booked.data.trial.id);
    expect(reloaded?.reminder24hSentAt).not.toBeNull();
  });

  it("scores placement quiz accurately and recommends the right level", async () => {
    // Answer all 5 Korean questions correctly => top band TOPIK II (Level 3–4)
    const highResult = await evaluatePlacementQuiz({
      languageSlug: "korean",
      answers: { "ko-1": 1, "ko-2": 1, "ko-3": 1, "ko-4": 1, "ko-5": 1 },
      leadName: "Tari",
      leadEmail: "tari@example.com",
      leadPhone: "+6281277778888",
      consent: true,
      locale: "en",
    });

    expect(highResult.ok).toBe(true);
    if (highResult.ok) {
      expect(highResult.data.submission.correctCount).toBe(5);
      expect(highResult.data.submission.suggestedLevel).toBe("TOPIK II (Level 3–4)");
    }

    // Answer 0 correctly => beginner band TOPIK I (Level 1)
    const lowResult = await evaluatePlacementQuiz({
      languageSlug: "korean",
      answers: { "ko-1": 0, "ko-2": 0, "ko-3": 0, "ko-4": 0, "ko-5": 0 },
      leadName: "Andi",
      leadEmail: "andi@example.com",
      leadPhone: "+6281277779999",
      consent: true,
      locale: "id",
    });

    expect(lowResult.ok).toBe(true);
    if (lowResult.ok) {
      expect(lowResult.data.submission.suggestedLevel).toBe("TOPIK I (Level 1)");
    }
  });
});
