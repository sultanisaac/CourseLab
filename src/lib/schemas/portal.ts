import { z } from "zod";
import { LocaleSchema, LocalizedStringSchema } from "./common";

export const StudentProfileSchema = z.object({
  id: z.string().min(1),
  parentUserId: z.string().nullable(),
  userId: z.string().nullable(),
  name: z.string().trim().min(2).max(100),
  birthDate: z.string().min(4).max(20),
  schoolLevel: z.string().trim().min(1).max(60),
  languagesOfInterest: z.array(z.string().min(1)),
  notes: z.string().max(500).default(""),
  createdAt: z.number().int(),
});
export type StudentProfile = z.infer<typeof StudentProfileSchema>;

export const CreateChildInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  birthDate: z.string().min(4).max(20),
  schoolLevel: z.string().trim().min(1).max(60),
  languagesOfInterest: z.array(z.string().min(1)).default([]),
  notes: z.string().trim().max(500).default(""),
  locale: LocaleSchema,
});
export type CreateChildInput = z.infer<typeof CreateChildInputSchema>;

export const AttendanceStatusSchema = z.enum(["present", "absent", "late", "excused"]);
export type AttendanceStatus = z.infer<typeof AttendanceStatusSchema>;

export const AttendanceRecordSchema = z.object({
  id: z.string().min(1),
  sessionId: z.string().min(1),
  classId: z.string().min(1),
  studentId: z.string().min(1),
  dateIso: z.string().min(1),
  status: AttendanceStatusSchema,
  note: z.string().max(300).default(""),
  tutorId: z.string().min(1),
  createdAt: z.number().int(),
});
export type AttendanceRecord = z.infer<typeof AttendanceRecordSchema>;

export const SkillScoresSchema = z.object({
  listening: z.number().int().min(0).max(100),
  speaking: z.number().int().min(0).max(100),
  reading: z.number().int().min(0).max(100),
  writing: z.number().int().min(0).max(100),
  vocabulary: z.number().int().min(0).max(100),
  grammar: z.number().int().min(0).max(100),
});
export type SkillScores = z.infer<typeof SkillScoresSchema>;

export const ProgressNoteSchema = z.object({
  id: z.string().min(1),
  dateIso: z.string().min(1),
  tutorName: z.string().min(1),
  topic: z.string().min(1),
  homework: z.string().default(""),
  comment: z.string().min(1),
});
export type ProgressNote = z.infer<typeof ProgressNoteSchema>;

export const StudentProgressSchema = z.object({
  studentId: z.string().min(1),
  programId: z.string().min(1),
  programSlug: z.string().min(1),
  currentLevel: z.string().min(1),
  targetLevel: z.string().min(1),
  levelProgressPercent: z.number().int().min(0).max(100),
  skills: SkillScoresSchema,
  notes: z.array(ProgressNoteSchema),
  tutorSummary: z.string().default(""),
  nextMonthGoal: z.string().default(""),
  lastUpdated: z.number().int(),
});
export type StudentProgress = z.infer<typeof StudentProgressSchema>;

export const RescheduleRequestSchema = z.object({
  id: z.string().min(1),
  requesterUserId: z.string().min(1),
  studentId: z.string().min(1),
  classId: z.string().min(1),
  requestedSlotNote: z.string().trim().min(3).max(200),
  reason: z.string().trim().min(3).max(400),
  status: z.enum(["PENDING", "APPROVED", "REJECTED"]),
  createdAt: z.number().int(),
});
export type RescheduleRequest = z.infer<typeof RescheduleRequestSchema>;

export const TutorAvailabilityBlockSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
});
export type TutorAvailabilityBlock = z.infer<typeof TutorAvailabilityBlockSchema>;

export const TutorAvailabilitySchema = z.object({
  tutorId: z.string().min(1),
  blocks: z.array(TutorAvailabilityBlockSchema),
  updatedAt: z.number().int(),
});
export type TutorAvailability = z.infer<typeof TutorAvailabilitySchema>;

export const AnnouncementSchema = z.object({
  id: z.string().min(1),
  title: LocalizedStringSchema,
  body: LocalizedStringSchema,
  active: z.boolean(),
  createdAt: z.number().int(),
});
export type Announcement = z.infer<typeof AnnouncementSchema>;
