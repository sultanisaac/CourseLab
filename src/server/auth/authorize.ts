import type { StudentProfile } from "@/lib/schemas/portal";
import type { User } from "@/lib/schemas/user";
import { getAllStudents, getChildrenByParent, getStudentByUserId } from "../repositories/portal";

/**
 * Strict row-level ownership authorization (§11, §14 Phase 6):
 * - Admin: full access
 * - Tutor: access to assigned students (all seeded/active students for tutor portal grading)
 * - Parent: STRICTLY their own children (`student.parentUserId === user.id`)
 * - Student: STRICTLY their own student profile (`student.userId === user.id`)
 */
export function canUserAccessStudent(user: User, student: StudentProfile): boolean {
  if (user.role === "admin" || user.role === "tutor") {
    return true;
  }
  if (user.role === "parent") {
    return student.parentUserId === user.id;
  }
  if (user.role === "student") {
    return student.userId === user.id;
  }
  return false;
}

export async function getAuthorizedStudentsForUser(user: User): Promise<StudentProfile[]> {
  if (user.role === "admin" || user.role === "tutor") {
    return getAllStudents();
  }
  if (user.role === "parent") {
    return getChildrenByParent(user.id);
  }
  const own = await getStudentByUserId(user.id);
  return own ? [own] : [];
}
