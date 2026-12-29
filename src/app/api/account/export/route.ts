import { NextResponse } from "next/server";
import { getAuthorizedStudentsForUser } from "@/server/auth/authorize";
import { getCurrentUser } from "@/server/auth/session";
import {
  getAttendanceByStudent,
  getEnrollmentsByUser,
  getInvoicesByUser,
  getProgressByStudent,
  getRescheduleRequestsByUser,
} from "@/server/repositories";

export const dynamic = "force-dynamic";

/**
 * UU PDP (Indonesian Personal Data Protection Law) personal data export.
 * Strictly scoped to the authenticated user; never includes passwordHash or other users' data.
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: { code: "UNAUTHORIZED", message: "Authentication required." } },
      { status: 401 },
    );
  }

  const [students, enrollments, invoices, reschedules] = await Promise.all([
    getAuthorizedStudentsForUser(user),
    getEnrollmentsByUser(user.id),
    getInvoicesByUser(user.id),
    getRescheduleRequestsByUser(user.id),
  ]);

  // Only export strictly owned students (for parent/student roles)
  const ownedStudents =
    user.role === "parent"
      ? students.filter((s) => s.parentUserId === user.id)
      : user.role === "student"
        ? students.filter((s) => s.userId === user.id)
        : [];

  const studentRecords = await Promise.all(
    ownedStudents.map(async (student) => ({
      student,
      progress: await getProgressByStudent(student.id),
      attendance: await getAttendanceByStudent(student.id),
    })),
  );

  const payload = {
    exportedAt: new Date().toISOString(),
    compliance: "UU PDP (Indonesia Personal Data Protection Law)",
    account: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      preferredLocale: user.preferredLocale,
      emailVerifiedAt: user.emailVerifiedAt,
      createdAt: user.createdAt,
    },
    students: studentRecords,
    enrollments,
    invoices,
    rescheduleRequests: reschedules,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="courselab-my-data-${user.id}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
