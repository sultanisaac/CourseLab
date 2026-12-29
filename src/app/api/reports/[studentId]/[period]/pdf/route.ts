import { NextResponse } from "next/server";
import type { Locale } from "@/i18n/routing";
import { buildReportCardPdf } from "@/lib/pdf-report";
import { getLocalizedText } from "@/lib/schemas/common";
import { canUserAccessStudent } from "@/server/auth/authorize";
import { getCurrentUser } from "@/server/auth/session";
import {
  getAttendanceByStudent,
  getProgramBySlug,
  getProgressByStudent,
  getStudentById,
} from "@/server/repositories";

export async function GET(
  request: Request,
  context: { params: Promise<{ studentId: string; period: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { studentId, period } = await context.params;
  const student = await getStudentById(studentId);
  if (!student) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }

  // Strict row-level ownership authorization (§14 Phase 6)
  if (!canUserAccessStudent(user, student)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [progressList, attendance] = await Promise.all([
    getProgressByStudent(student.id),
    getAttendanceByStudent(student.id),
  ]);

  const progress = progressList[0] ?? {
    studentId: student.id,
    programId: "prog-mandarin",
    programSlug: "mandarin",
    currentLevel: "Level 1",
    targetLevel: "Level 2",
    levelProgressPercent: 25,
    skills: {
      listening: 75,
      speaking: 75,
      reading: 75,
      writing: 75,
      vocabulary: 75,
      grammar: 75,
    },
    notes: [],
    tutorSummary: "",
    nextMonthGoal: "",
    lastUpdated: Date.now(),
  };

  const url = new URL(request.url);
  const localeParam = url.searchParams.get("locale");
  const locale: Locale =
    localeParam === "en" || localeParam === "id" ? localeParam : user.preferredLocale;

  const program = await getProgramBySlug(progress.programSlug);
  const programTitle = program ? getLocalizedText(program.name, locale) : progress.programSlug;

  const presentCount = attendance.filter(
    (a) => a.status === "present" || a.status === "late",
  ).length;
  const attendancePercent =
    attendance.length > 0 ? Math.round((presentCount / attendance.length) * 100) : 100;

  const pdfBytes = buildReportCardPdf({
    student,
    progress,
    programTitle,
    period,
    attendancePercent,
    locale,
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="courselab-report-${student.id}-${period}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
