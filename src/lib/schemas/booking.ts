import { z } from "zod";
import { INDONESIAN_PHONE_REGEX, normalizeIndonesianPhone } from "./auth";
import { ClassFormatSchema, DeliveryModeSchema } from "./catalog";
import { LocaleSchema, LocalizedStringSchema } from "./common";

export const TrialStatusSchema = z.enum(["NEW", "CONFIRMED", "ATTENDED", "CONVERTED", "LOST"]);
export type TrialStatus = z.infer<typeof TrialStatusSchema>;

export const LearnerTypeSchema = z.enum(["self", "child"]);
export type LearnerType = z.infer<typeof LearnerTypeSchema>;

export const BookTrialInputSchema = z
  .object({
    programSlug: z.string().min(1),
    level: z.string().min(1).max(80),
    format: ClassFormatSchema,
    delivery: DeliveryModeSchema,
    branchId: z.string().nullable(),
    classId: z.string().nullable(),
    tutorId: z.string().nullable(),
    /** ISO datetime string for private/semi-private trial slot (UTC) */
    preferredSlotIso: z.string().nullable(),
    learnerType: LearnerTypeSchema,
    studentName: z.string().trim().min(2).max(100),
    studentAge: z.number().int().min(4).max(99),
    learningGoal: z.string().trim().max(500).default(""),
    contactName: z.string().trim().min(2).max(100),
    contactEmail: z
      .string()
      .trim()
      .email()
      .max(150)
      .transform((v) => v.toLowerCase()),
    contactPhone: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s-]/g, ""))
      .refine((v) => INDONESIAN_PHONE_REGEX.test(v), "INVALID_PHONE")
      .transform(normalizeIndonesianPhone),
    consent: z.literal(true),
    source: z.string().trim().max(60).default("website"),
    locale: LocaleSchema,
  })
  .refine(
    (data) => {
      if (data.format === "group") {
        return Boolean(data.classId);
      }
      return Boolean(data.preferredSlotIso);
    },
    {
      message: "SCHEDULE_REQUIRED",
      path: ["preferredSlotIso"],
    },
  );
export type BookTrialInput = z.infer<typeof BookTrialInputSchema>;

export const TrialBookingSchema = z.object({
  id: z.string().min(1),
  userId: z.string().nullable(),
  programId: z.string().min(1),
  programSlug: z.string().min(1),
  level: z.string().min(1),
  format: ClassFormatSchema,
  delivery: DeliveryModeSchema,
  branchId: z.string().nullable(),
  classId: z.string().nullable(),
  tutorId: z.string().nullable(),
  scheduledAtIso: z.string().min(1),
  learnerType: LearnerTypeSchema,
  studentName: z.string().min(1),
  studentAge: z.number().int(),
  learningGoal: z.string(),
  contactName: z.string().min(1),
  contactEmail: z.string().email(),
  contactPhone: z.string().min(8),
  status: TrialStatusSchema,
  source: z.string(),
  locale: LocaleSchema,
  reminder24hSentAt: z.number().int().nullable(),
  reminder2hSentAt: z.number().int().nullable(),
  adminNote: z.string(),
  createdAt: z.number().int(),
  updatedAt: z.number().int(),
});
export type TrialBooking = z.infer<typeof TrialBookingSchema>;

export const UpdateTrialStatusInputSchema = z.object({
  trialId: z.string().min(1),
  status: TrialStatusSchema,
  adminNote: z.string().max(500).optional(),
  locale: LocaleSchema,
});
export type UpdateTrialStatusInput = z.infer<typeof UpdateTrialStatusInputSchema>;

export const PlacementQuestionSchema = z.object({
  id: z.string().min(1),
  prompt: LocalizedStringSchema,
  options: z.array(z.string().min(1)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  weight: z.number().int().min(1).max(3),
});
export type PlacementQuestion = z.infer<typeof PlacementQuestionSchema>;

export const PlacementLevelBandSchema = z.object({
  minScore: z.number().int().min(0),
  maxScore: z.number().int().min(0),
  level: z.string().min(1),
  summary: LocalizedStringSchema,
});
export type PlacementLevelBand = z.infer<typeof PlacementLevelBandSchema>;

export const PlacementQuizSchema = z.object({
  languageSlug: z.string().min(1),
  title: LocalizedStringSchema,
  questions: z.array(PlacementQuestionSchema).min(5),
  levelBands: z.array(PlacementLevelBandSchema).min(2),
});
export type PlacementQuiz = z.infer<typeof PlacementQuizSchema>;

export const SubmitPlacementInputSchema = z.object({
  languageSlug: z.string().min(1),
  answers: z.record(z.string(), z.number().int().min(0).max(3)),
  leadName: z.string().trim().min(2).max(100),
  leadEmail: z
    .string()
    .trim()
    .email()
    .max(150)
    .transform((v) => v.toLowerCase()),
  leadPhone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, ""))
    .refine((v) => INDONESIAN_PHONE_REGEX.test(v), "INVALID_PHONE")
    .transform(normalizeIndonesianPhone),
  consent: z.literal(true),
  locale: LocaleSchema,
});
export type SubmitPlacementInput = z.infer<typeof SubmitPlacementInputSchema>;

export const PlacementSubmissionSchema = z.object({
  id: z.string().min(1),
  languageSlug: z.string().min(1),
  score: z.number().int().min(0),
  maxScore: z.number().int().positive(),
  correctCount: z.number().int().min(0),
  totalQuestions: z.number().int().positive(),
  suggestedLevel: z.string().min(1),
  leadName: z.string().min(1),
  leadEmail: z.string().email(),
  leadPhone: z.string().min(8),
  locale: LocaleSchema,
  createdAt: z.number().int(),
});
export type PlacementSubmission = z.infer<typeof PlacementSubmissionSchema>;
