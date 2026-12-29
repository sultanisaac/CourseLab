import { z } from "zod";
import { LocaleSchema, LocalizedStringSchema } from "./common";

export const EnrollmentStatusSchema = z.enum([
  "PENDING_PAYMENT",
  "ACTIVE",
  "PAUSED",
  "PAYMENT_OVERDUE",
  "CANCELLED",
]);
export type EnrollmentStatus = z.infer<typeof EnrollmentStatusSchema>;

export const EnrollmentSchema = z.object({
  id: z.string().min(1),
  payerUserId: z.string().min(1),
  studentName: z.string().min(2).max(100),
  programId: z.string().min(1),
  programSlug: z.string().min(1),
  packageId: z.string().min(1),
  classId: z.string().nullable(),
  status: EnrollmentStatusSchema,
  billingDay: z.number().int().min(1).max(28),
  startDate: z.string().min(1),
  locale: LocaleSchema,
  createdAt: z.number().int(),
  updatedAt: z.number().int(),
});
export type Enrollment = z.infer<typeof EnrollmentSchema>;

export const InvoiceStatusSchema = z.enum(["PENDING", "PAID", "EXPIRED", "FAILED", "REFUNDED"]);
export type InvoiceStatus = z.infer<typeof InvoiceStatusSchema>;

export const InvoiceSchema = z.object({
  id: z.string().min(1),
  enrollmentId: z.string().min(1),
  payerUserId: z.string().min(1),
  studentName: z.string().min(1),
  programName: LocalizedStringSchema,
  packageName: LocalizedStringSchema,
  /** Billing period YYYY-MM */
  period: z.string().regex(/^\d{4}-\d{2}$/),
  subtotalIdr: z.number().int().nonnegative(),
  discountIdr: z.number().int().nonnegative(),
  discountReason: z.string().nullable(),
  lateFeeIdr: z.number().int().nonnegative(),
  /** Final integer IDR amount payable */
  amount: z.number().int().nonnegative(),
  currency: z.literal("IDR"),
  status: InvoiceStatusSchema,
  dueDateIso: z.string().min(1),
  xenditInvoiceId: z.string().nullable(),
  xenditUrl: z.string().nullable(),
  paidAt: z.number().int().nullable(),
  paymentMethod: z.string().nullable(),
  manualNote: z.string().nullable(),
  remindersSent: z.array(z.string()),
  locale: LocaleSchema,
  createdAt: z.number().int(),
  updatedAt: z.number().int(),
});
export type Invoice = z.infer<typeof InvoiceSchema>;

export const CreateEnrollmentInputSchema = z.object({
  programSlug: z.string().min(1),
  packageId: z.string().min(1),
  studentName: z.string().trim().min(2).max(100),
  classId: z.string().nullable().default(null),
  locale: LocaleSchema,
});
export type CreateEnrollmentInput = z.infer<typeof CreateEnrollmentInputSchema>;

export const XenditWebhookPayloadSchema = z.object({
  id: z.string().min(1),
  external_id: z.string().min(1),
  status: z.enum(["PAID", "SETTLED", "EXPIRED", "PENDING"]),
  amount: z.number().nonnegative(),
  paid_amount: z.number().nonnegative().optional(),
  payment_method: z.string().optional(),
  payment_channel: z.string().optional(),
  paid_at: z.string().optional(),
});
export type XenditWebhookPayload = z.infer<typeof XenditWebhookPayloadSchema>;

export const MarkManualPaymentInputSchema = z.object({
  invoiceId: z.string().min(1),
  paymentMethod: z.enum(["CASH", "BANK_TRANSFER"]),
  manualNote: z.string().trim().min(3).max(300),
  locale: LocaleSchema,
});
export type MarkManualPaymentInput = z.infer<typeof MarkManualPaymentInputSchema>;

export const BillingAuditEntrySchema = z.object({
  id: z.string().min(1),
  actorUserId: z.string().min(1),
  action: z.enum(["MANUAL_PAYMENT", "INVOICE_CREATED", "STATUS_CHANGED"]),
  invoiceId: z.string().min(1),
  note: z.string(),
  createdAt: z.number().int(),
});
export type BillingAuditEntry = z.infer<typeof BillingAuditEntrySchema>;
