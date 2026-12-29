import { z } from "zod";
import {
  type Announcement,
  AnnouncementSchema,
  type AttendanceRecord,
  AttendanceRecordSchema,
  type RescheduleRequest,
  RescheduleRequestSchema,
  type StudentProfile,
  StudentProfileSchema,
  type StudentProgress,
  StudentProgressSchema,
  type TutorAvailability,
  TutorAvailabilitySchema,
} from "@/lib/schemas/portal";
import { ensureDevSeeded } from "../bootstrap";
import { redisKeys } from "../keys";
import { getRedis } from "../redis";

const AttendanceListSchema = z.array(AttendanceRecordSchema);
const RescheduleListSchema = z.array(RescheduleRequestSchema);
const AnnouncementListSchema = z.array(AnnouncementSchema);

export async function upsertStudentProfile(input: StudentProfile): Promise<StudentProfile> {
  const student = StudentProfileSchema.parse(input);
  const redis = getRedis();

  await redis.set(redisKeys.student(student.id), student);
  await redis.sadd(redisKeys.studentsAll(), student.id);
  if (student.parentUserId) {
    await redis.sadd(redisKeys.parentChildren(student.parentUserId), student.id);
  }
  if (student.userId) {
    await redis.set(redisKeys.studentByUser(student.userId), student.id);
  }

  return student;
}

export async function getStudentById(studentId: string): Promise<StudentProfile | null> {
  await ensureDevSeeded();
  const raw = await getRedis().get(redisKeys.student(studentId));
  if (!raw) return null;
  return StudentProfileSchema.parse(raw);
}

export async function getChildrenByParent(parentUserId: string): Promise<StudentProfile[]> {
  await ensureDevSeeded();
  const redis = getRedis();
  const ids = await redis.smembers(redisKeys.parentChildren(parentUserId));
  if (ids.length === 0) return [];
  const rows = await Promise.all(ids.map((id) => redis.get(redisKeys.student(id))));
  return rows
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .map((r) => StudentProfileSchema.parse(r))
    .sort((a, b) => a.createdAt - b.createdAt);
}

export async function getStudentByUserId(userId: string): Promise<StudentProfile | null> {
  await ensureDevSeeded();
  const id = await getRedis().get<string>(redisKeys.studentByUser(userId));
  if (!id) return null;
  return getStudentById(id);
}

export async function getAllStudents(): Promise<StudentProfile[]> {
  await ensureDevSeeded();
  const redis = getRedis();
  const ids = await redis.smembers(redisKeys.studentsAll());
  if (ids.length === 0) return [];
  const rows = await Promise.all(ids.map((id) => redis.get(redisKeys.student(id))));
  return rows
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .map((r) => StudentProfileSchema.parse(r))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function upsertStudentProgress(input: StudentProgress): Promise<StudentProgress> {
  const progress = StudentProgressSchema.parse(input);
  const redis = getRedis();
  await redis.set(redisKeys.progress(progress.studentId, progress.programId), progress);
  await redis.sadd(redisKeys.progressByStudent(progress.studentId), progress.programId);
  return progress;
}

export async function getProgressByStudent(studentId: string): Promise<StudentProgress[]> {
  await ensureDevSeeded();
  const redis = getRedis();
  const programIds = await redis.smembers(redisKeys.progressByStudent(studentId));
  if (programIds.length === 0) return [];
  const rows = await Promise.all(
    programIds.map((pid) => redis.get(redisKeys.progress(studentId, pid))),
  );
  return rows
    .filter((r): r is NonNullable<typeof r> => r !== null)
    .map((r) => StudentProgressSchema.parse(r))
    .sort((a, b) => b.lastUpdated - a.lastUpdated);
}

export async function recordAttendance(input: AttendanceRecord): Promise<AttendanceRecord> {
  const record = AttendanceRecordSchema.parse(input);
  const redis = getRedis();
  await redis.set(redisKeys.attendance(record.sessionId, record.studentId), record);

  const raw = await redis.get(redisKeys.attendanceByStudent(record.studentId));
  const existing = raw ? AttendanceListSchema.parse(raw) : [];
  const filtered = existing.filter((r) => r.id !== record.id);
  await redis.set(redisKeys.attendanceByStudent(record.studentId), [record, ...filtered]);
  return record;
}

export async function getAttendanceByStudent(studentId: string): Promise<AttendanceRecord[]> {
  await ensureDevSeeded();
  const raw = await getRedis().get(redisKeys.attendanceByStudent(studentId));
  if (!raw) return [];
  return AttendanceListSchema.parse(raw).sort((a, b) => b.dateIso.localeCompare(a.dateIso));
}

export async function addRescheduleRequest(input: RescheduleRequest): Promise<RescheduleRequest> {
  const req = RescheduleRequestSchema.parse(input);
  const redis = getRedis();
  const raw = await redis.get(redisKeys.rescheduleByUser(req.requesterUserId));
  const existing = raw ? RescheduleListSchema.parse(raw) : [];
  await redis.set(redisKeys.rescheduleByUser(req.requesterUserId), [req, ...existing]);
  return req;
}

export async function getRescheduleRequestsByUser(userId: string): Promise<RescheduleRequest[]> {
  await ensureDevSeeded();
  const raw = await getRedis().get(redisKeys.rescheduleByUser(userId));
  if (!raw) return [];
  return RescheduleListSchema.parse(raw);
}

export async function saveTutorAvailability(input: TutorAvailability): Promise<TutorAvailability> {
  const avail = TutorAvailabilitySchema.parse(input);
  await getRedis().set(redisKeys.tutorAvailability(avail.tutorId), avail);
  return avail;
}

export async function getTutorAvailability(tutorId: string): Promise<TutorAvailability> {
  await ensureDevSeeded();
  const raw = await getRedis().get(redisKeys.tutorAvailability(tutorId));
  if (!raw) {
    return {
      tutorId,
      blocks: [
        { dayOfWeek: 2, startTime: "18:00", endTime: "21:00" },
        { dayOfWeek: 4, startTime: "18:00", endTime: "21:00" },
        { dayOfWeek: 6, startTime: "09:00", endTime: "15:00" },
      ],
      updatedAt: Date.now(),
    };
  }
  return TutorAvailabilitySchema.parse(raw);
}

export async function saveAnnouncements(items: Announcement[]): Promise<Announcement[]> {
  const parsed = AnnouncementListSchema.parse(items);
  await getRedis().set(redisKeys.announcementsAll(), parsed);
  return parsed;
}

export async function getAllAnnouncements(options?: {
  activeOnly?: boolean;
}): Promise<Announcement[]> {
  await ensureDevSeeded();
  const raw = await getRedis().get(redisKeys.announcementsAll());
  if (!raw) return [];
  const parsed = AnnouncementListSchema.parse(raw).sort((a, b) => b.createdAt - a.createdAt);
  return options?.activeOnly ? parsed.filter((a) => a.active) : parsed;
}
