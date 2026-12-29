import { beforeEach, describe, expect, it } from "vitest";
import { buildReportCardPdf } from "@/lib/pdf-report";
import type { StudentProfile, StudentProgress } from "@/lib/schemas/portal";
import type { User } from "@/lib/schemas/user";
import { canUserAccessStudent, getAuthorizedStudentsForUser } from "@/server/auth/authorize";
import { ensureDevSeeded, resetDevSeedStateForTesting } from "@/server/bootstrap";
import { InMemoryRedisStore, setRedisForTesting } from "@/server/redis";
import {
  addRescheduleRequest,
  getAllAnnouncements,
  getAttendanceByStudent,
  getRescheduleRequestsByUser,
  getStudentById,
  getTutorAvailability,
  getUserByEmail,
  recordAttendance,
  saveTutorAvailability,
} from "@/server/repositories";

describe("Phase 6 portals: row-level authorization, PDF report card, and repositories", () => {
  beforeEach(() => {
    setRedisForTesting(new InMemoryRedisStore());
    resetDevSeedStateForTesting();
  });

  it("enforces strict row-level ownership in canUserAccessStudent and getAuthorizedStudentsForUser", async () => {
    await ensureDevSeeded();

    const parent = await getUserByEmail("parent@courselab.id");
    const studentUser = await getUserByEmail("student@courselab.id");
    const tutor = await getUserByEmail("tutor@courselab.id");
    const admin = await getUserByEmail("admin@courselab.id");

    expect(parent).not.toBeNull();
    expect(studentUser).not.toBeNull();
    expect(tutor).not.toBeNull();
    expect(admin).not.toBeNull();

    const alya = await getStudentById("stu-alya");
    const bima = await getStudentById("stu-bima");
    const kevin = await getStudentById("stu-kevin");

    expect(alya).not.toBeNull();
    expect(bima).not.toBeNull();
    expect(kevin).not.toBeNull();

    const otherParent: User = {
      ...(parent as User),
      id: "user-other-parent-999",
      email: "stranger@example.com",
    };

    // Parent can ONLY access own children (Alya & Bima), NEVER Kevin
    expect(canUserAccessStudent(parent as User, alya as StudentProfile)).toBe(true);
    expect(canUserAccessStudent(parent as User, bima as StudentProfile)).toBe(true);
    expect(canUserAccessStudent(parent as User, kevin as StudentProfile)).toBe(false);

    // Another unrelated parent CANNOT access Alya or Bima
    expect(canUserAccessStudent(otherParent, alya as StudentProfile)).toBe(false);
    expect(canUserAccessStudent(otherParent, bima as StudentProfile)).toBe(false);

    // Student can ONLY access own profile (Kevin), NEVER Alya
    expect(canUserAccessStudent(studentUser as User, kevin as StudentProfile)).toBe(true);
    expect(canUserAccessStudent(studentUser as User, alya as StudentProfile)).toBe(false);

    // Tutor & Admin have access to students
    expect(canUserAccessStudent(tutor as User, alya as StudentProfile)).toBe(true);
    expect(canUserAccessStudent(admin as User, kevin as StudentProfile)).toBe(true);

    // Verify list scoping
    const parentStudents = await getAuthorizedStudentsForUser(parent as User);
    expect(parentStudents.map((s) => s.id).sort()).toEqual(["stu-alya", "stu-bima"]);

    const ownStudents = await getAuthorizedStudentsForUser(studentUser as User);
    expect(ownStudents.map((s) => s.id)).toEqual(["stu-kevin"]);

    const otherParentStudents = await getAuthorizedStudentsForUser(otherParent);
    expect(otherParentStudents).toEqual([]);
  });

  it("generates valid bilingual PDF 1.4 monthly student report cards", () => {
    const student: StudentProfile = {
      id: "stu-test",
      name: "Alya Putri",
      birthDate: "2014-05-12",
      schoolLevel: "SD Kelas 6",
      parentUserId: "user-parent-demo",
      userId: null,
      languagesOfInterest: ["mandarin"],
      notes: "",
      createdAt: Date.now(),
    };
    const progress: StudentProgress = {
      studentId: "stu-test",
      programId: "prog-mandarin",
      programSlug: "mandarin",
      currentLevel: "HSK 2",
      targetLevel: "HSK 3",
      levelProgressPercent: 74,
      skills: {
        listening: 85,
        speaking: 82,
        reading: 88,
        writing: 76,
        vocabulary: 90,
        grammar: 80,
      },
      notes: [],
      tutorSummary: "Great pronunciation improvement.",
      nextMonthGoal: "Complete HSK 3 mock listening.",
      lastUpdated: Date.now(),
    };

    const enBytes = buildReportCardPdf({
      student,
      progress,
      programTitle: "Mandarin Chinese",
      period: "2026-05",
      attendancePercent: 96,
      locale: "en",
    });
    const enText = new TextDecoder().decode(enBytes);
    expect(enText.startsWith("%PDF-1.4\n")).toBe(true);
    expect(enText.trimEnd().endsWith("%%EOF")).toBe(true);
    expect(enText).toContain("MONTHLY STUDENT PROGRESS REPORT CARD");
    expect(enText).toContain("Alya Putri");
    expect(enText).toContain("96%");

    const idBytes = buildReportCardPdf({
      student,
      progress,
      programTitle: "Bahasa Mandarin",
      period: "2026-05",
      attendancePercent: 96,
      locale: "id",
    });
    const idText = new TextDecoder().decode(idBytes);
    expect(idText.startsWith("%PDF-1.4\n")).toBe(true);
    expect(idText).toContain("RAPOR PROGRES BELAJAR BULANAN");
    expect(idText).toContain("HSK 2 -> HSK 3 \\(74%\\)");
  });

  it("persists attendance, reschedule requests, tutor availability, and seeded announcements", async () => {
    await ensureDevSeeded();

    const announcements = await getAllAnnouncements({ activeOnly: true });
    expect(announcements.length).toBeGreaterThan(0);

    await recordAttendance({
      id: "att-unit-1",
      sessionId: "cls-mandarin-hsk1",
      classId: "cls-mandarin-hsk1",
      studentId: "stu-alya",
      dateIso: "2026-05-20",
      status: "present",
      note: "Active participation",
      tutorId: "user-tutor-demo",
      createdAt: Date.now(),
    });
    const att = await getAttendanceByStudent("stu-alya");
    expect(att.some((r) => r.id === "att-unit-1")).toBe(true);

    await addRescheduleRequest({
      id: "rsch-unit-1",
      requesterUserId: "user-parent-demo",
      studentId: "stu-alya",
      classId: "cls-mandarin-hsk1",
      requestedSlotNote: "Sabtu 14:00 WIB",
      reason: "Acara keluarga",
      status: "PENDING",
      createdAt: Date.now(),
    });
    const reschedules = await getRescheduleRequestsByUser("user-parent-demo");
    expect(reschedules.some((r) => r.id === "rsch-unit-1")).toBe(true);

    await saveTutorAvailability({
      tutorId: "user-tutor-demo",
      blocks: [{ dayOfWeek: 5, startTime: "16:00", endTime: "19:00" }],
      updatedAt: Date.now(),
    });
    const avail = await getTutorAvailability("user-tutor-demo");
    expect(avail.blocks).toHaveLength(1);
    expect(avail.blocks[0]?.dayOfWeek).toBe(5);
  });
});
