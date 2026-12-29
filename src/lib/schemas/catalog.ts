import { z } from "zod";
import { LocalizedStringSchema } from "./common";

export const ProgramCategorySchema = z.enum(["language", "bimbel"]);
export type ProgramCategory = z.infer<typeof ProgramCategorySchema>;

export const ClassFormatSchema = z.enum(["private", "semi_private", "group"]);
export type ClassFormat = z.infer<typeof ClassFormatSchema>;

export const DeliveryModeSchema = z.enum(["online", "offline", "hybrid"]);
export type DeliveryMode = z.infer<typeof DeliveryModeSchema>;

export const AgeGroupSchema = z.enum(["kids", "teens", "adults"]);
export type AgeGroup = z.infer<typeof AgeGroupSchema>;

export const ProgramSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  category: ProgramCategorySchema,
  languageCode: z.string().nullable(),
  flagEmoji: z.string().min(1),
  name: LocalizedStringSchema,
  shortDescription: LocalizedStringSchema,
  description: LocalizedStringSchema,
  levels: z.array(z.string().min(1)).min(1),
  examPrep: z.array(z.string()),
  subjects: z.array(z.string()),
  formats: z.array(ClassFormatSchema).min(1),
  deliveryModes: z.array(DeliveryModeSchema).min(1),
  ageGroups: z.array(AgeGroupSchema).min(1),
  sortOrder: z.number().int().nonnegative(),
  active: z.boolean(),
});
export type Program = z.infer<typeof ProgramSchema>;

export const PackageSchema = z.object({
  id: z.string().min(1),
  programId: z.string().min(1),
  format: ClassFormatSchema,
  sessionsPerMonth: z.number().int().positive(),
  durationMin: z.number().int().positive(),
  /** Integer amount in IDR (never floating-point). */
  priceMonthly: z.number().int().nonnegative(),
  name: LocalizedStringSchema,
  description: LocalizedStringSchema,
  featured: z.boolean(),
  active: z.boolean(),
});
export type CoursePackage = z.infer<typeof PackageSchema>;

export const ClassStatusSchema = z.enum(["open", "full", "closed"]);
export type ClassStatus = z.infer<typeof ClassStatusSchema>;

export const ClassScheduleSchema = z.object({
  id: z.string().min(1),
  programId: z.string().min(1),
  programSlug: z.string().min(1),
  level: z.string().min(1),
  format: ClassFormatSchema,
  delivery: DeliveryModeSchema,
  tutorId: z.string().min(1),
  branchId: z.string().nullable(),
  capacity: z.number().int().positive(),
  seatsTaken: z.number().int().nonnegative(),
  /** 0 = Sunday .. 6 = Saturday */
  dayOfWeek: z.number().int().min(0).max(6),
  /** HH:mm in WIB (Asia/Jakarta) */
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  /** HH:mm in WIB (Asia/Jakarta) */
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  startDate: z.string().min(1),
  status: ClassStatusSchema,
});
export type ClassSchedule = z.infer<typeof ClassScheduleSchema>;

export const TutorSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  bio: LocalizedStringSchema,
  languages: z.array(z.string().min(1)).min(1),
  certifications: z.array(z.string()),
  isNativeSpeaker: z.boolean(),
  experienceYears: z.number().int().nonnegative(),
  photoUrl: z.string().min(1),
  active: z.boolean(),
});
export type Tutor = z.infer<typeof TutorSchema>;

export const BranchSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: LocalizedStringSchema,
  address: z.string().min(1),
  city: z.string().min(1),
  mapsUrl: z.string().url(),
  hours: LocalizedStringSchema,
  phone: z.string().min(1),
  facilities: z.array(z.string()),
  active: z.boolean(),
});
export type Branch = z.infer<typeof BranchSchema>;

export const BusinessSettingsSchema = z.object({
  whatsappNumber: z.string().min(8),
  billingDay: z.number().int().min(1).max(28),
  lateFeeIdr: z.number().int().nonnegative(),
  rescheduleWindowHours: z.number().int().nonnegative(),
  siblingDiscountPercent: z.number().int().min(0).max(50),
  multiCourseDiscountPercent: z.number().int().min(0).max(50),
  xenditMode: z.enum(["test", "live"]),
});
export type BusinessSettings = z.infer<typeof BusinessSettingsSchema>;
