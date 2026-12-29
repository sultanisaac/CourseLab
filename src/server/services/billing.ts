import { nanoid } from "nanoid";
import { formatIDR } from "@/lib/format";
import {
  type CreateEnrollmentInput,
  type Enrollment,
  type Invoice,
  type MarkManualPaymentInput,
  type XenditWebhookPayload,
  XenditWebhookPayloadSchema,
} from "@/lib/schemas/billing";
import type { BusinessSettings } from "@/lib/schemas/catalog";
import { type ActionResult, getLocalizedText } from "@/lib/schemas/common";
import type { User } from "@/lib/schemas/user";
import { safeEqual } from "../auth/tokens";
import { redisKeys } from "../keys";
import { getRedis } from "../redis";
import {
  getAllEnrollments,
  getAllInvoices,
  getEnrollmentById,
  getEnrollmentsByUser,
  getInvoiceByEnrollmentPeriod,
  getInvoiceById,
  getInvoiceByXenditId,
  recordBillingAudit,
  upsertEnrollment,
  upsertInvoice,
} from "../repositories/billing";
import { getAllPackages, getProgramBySlug } from "../repositories/programs";
import { getBusinessSettings } from "../repositories/settings";
import { getUserById } from "../repositories/users";
import { sendInvoiceEmail, sendPaymentReceiptEmail } from "./email";
import { createXenditInvoice, getExpectedXenditWebhookToken } from "./xendit";

const WEBHOOK_IDEMPOTENCY_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export function formatBillingPeriod(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function computeEnrollmentDiscount(params: {
  existingEnrollments: Enrollment[];
  studentName: string;
  programSlug: string;
  subtotalIdr: number;
  settings: BusinessSettings;
}): { discountIdr: number; discountReason: string | null } {
  const activeOrPending = params.existingEnrollments.filter(
    (e) => e.status === "ACTIVE" || e.status === "PENDING_PAYMENT",
  );
  if (activeOrPending.length === 0) {
    return { discountIdr: 0, discountReason: null };
  }

  const normalizedName = params.studentName.trim().toLowerCase();
  const hasOtherChild = activeOrPending.some(
    (e) => e.studentName.trim().toLowerCase() !== normalizedName,
  );
  const hasOtherProgramSameStudent = activeOrPending.some(
    (e) =>
      e.studentName.trim().toLowerCase() === normalizedName && e.programSlug !== params.programSlug,
  );

  if (hasOtherChild && params.settings.siblingDiscountPercent > 0) {
    const pct = params.settings.siblingDiscountPercent;
    return {
      discountIdr: Math.round((params.subtotalIdr * pct) / 100),
      discountReason: `Sibling Discount (${pct}%)`,
    };
  }

  if (hasOtherProgramSameStudent && params.settings.multiCourseDiscountPercent > 0) {
    const pct = params.settings.multiCourseDiscountPercent;
    return {
      discountIdr: Math.round((params.subtotalIdr * pct) / 100),
      discountReason: `Multi-Course Discount (${pct}%)`,
    };
  }

  return { discountIdr: 0, discountReason: null };
}

export interface EnrollmentWithInvoiceResult {
  enrollment: Enrollment;
  invoice: Invoice;
}

export async function createEnrollmentWithFirstInvoice(
  user: User,
  input: CreateEnrollmentInput,
): Promise<ActionResult<EnrollmentWithInvoiceResult>> {
  const [program, allPackages, settings, existingEnrollments] = await Promise.all([
    getProgramBySlug(input.programSlug),
    getAllPackages({ activeOnly: true }),
    getBusinessSettings(),
    getEnrollmentsByUser(user.id),
  ]);

  if (!program) {
    return {
      ok: false,
      error: {
        code: "PROGRAM_NOT_FOUND",
        message: input.locale === "en" ? "Program not found." : "Program tidak ditemukan.",
      },
    };
  }

  const pkg = allPackages.find((p) => p.id === input.packageId);
  if (!pkg) {
    return {
      ok: false,
      error: {
        code: "PACKAGE_NOT_FOUND",
        message: input.locale === "en" ? "Package not found." : "Paket tidak ditemukan.",
      },
    };
  }

  const now = new Date();
  const nowMs = now.getTime();
  const period = formatBillingPeriod(now);

  const enrollment: Enrollment = await upsertEnrollment({
    id: `enr-${nanoid(10)}`,
    payerUserId: user.id,
    studentName: input.studentName,
    programId: program.id,
    programSlug: program.slug,
    packageId: pkg.id,
    classId: input.classId,
    status: "PENDING_PAYMENT",
    billingDay: settings.billingDay,
    startDate: now.toISOString().slice(0, 10),
    locale: input.locale,
    createdAt: nowMs,
    updatedAt: nowMs,
  });

  const subtotalIdr = pkg.priceMonthly;
  const { discountIdr, discountReason } = computeEnrollmentDiscount({
    existingEnrollments,
    studentName: input.studentName,
    programSlug: program.slug,
    subtotalIdr,
    settings,
  });
  const totalAmount = Math.max(subtotalIdr - discountIdr, 0);

  const invoiceId = `inv-${nanoid(10)}`;
  const dueDateIso = new Date(nowMs + 3 * 24 * 60 * 60 * 1000).toISOString();
  const programLabel = getLocalizedText(program.name, input.locale);
  const packageLabel = getLocalizedText(pkg.name, input.locale);

  const xendit = await createXenditInvoice({
    invoiceId,
    amountIdr: totalAmount,
    payerEmail: user.email,
    customerName: user.name,
    customerPhone: user.phone,
    description: `${programLabel} (${packageLabel}, ${period})`,
    itemName: `${programLabel} (${packageLabel})`,
    locale: input.locale,
  });

  const invoice: Invoice = await upsertInvoice({
    id: invoiceId,
    enrollmentId: enrollment.id,
    payerUserId: user.id,
    studentName: enrollment.studentName,
    programName: program.name,
    packageName: pkg.name,
    period,
    subtotalIdr,
    discountIdr,
    discountReason,
    lateFeeIdr: 0,
    amount: totalAmount,
    currency: "IDR",
    status: "PENDING",
    dueDateIso,
    xenditInvoiceId: xendit.xenditInvoiceId,
    xenditUrl: xendit.invoiceUrl,
    paidAt: null,
    paymentMethod: null,
    manualNote: null,
    remindersSent: [],
    locale: input.locale,
    createdAt: nowMs,
    updatedAt: nowMs,
  });

  await sendInvoiceEmail({
    to: user.email,
    payerName: user.name,
    studentName: enrollment.studentName,
    programName: programLabel,
    period,
    amountFormatted: formatIDR(invoice.amount, input.locale),
    invoiceId: invoice.id,
    payUrl: xendit.invoiceUrl,
    locale: input.locale,
  });

  return { ok: true, data: { enrollment, invoice } };
}

export interface WebhookProcessResult {
  duplicate: boolean;
  invoiceId: string;
  status: Invoice["status"];
}

/**
 * Verifies Xendit callback token, validates payload, guarantees 7-day idempotency,
 * and enforces monotonic status transitions (PAID/REFUNDED never revert to PENDING/EXPIRED).
 */
export async function processXenditWebhook(
  rawBody: unknown,
  callbackToken: string | null,
): Promise<{ httpStatus: number; body: ActionResult<WebhookProcessResult> }> {
  const expectedToken = getExpectedXenditWebhookToken();
  if (!expectedToken || !callbackToken || !safeEqual(callbackToken, expectedToken)) {
    return {
      httpStatus: 401,
      body: {
        ok: false,
        error: { code: "UNAUTHORIZED", message: "Invalid webhook callback token" },
      },
    };
  }

  const parsed = XenditWebhookPayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return {
      httpStatus: 400,
      body: {
        ok: false,
        error: { code: "INVALID_PAYLOAD", message: "Invalid Xendit webhook payload" },
      },
    };
  }

  const payload: XenditWebhookPayload = parsed.data;
  const eventId = `${payload.id}:${payload.status}`;
  const redis = getRedis();

  // Atomic idempotency guard (7-day TTL)
  const acquired = await redis.set(redisKeys.webhookProcessed(eventId), "1", {
    nx: true,
    ex: WEBHOOK_IDEMPOTENCY_TTL_SECONDS,
  });

  const existingInvoice =
    (await getInvoiceById(payload.external_id)) ?? (await getInvoiceByXenditId(payload.id));

  if (!acquired) {
    return {
      httpStatus: 200,
      body: {
        ok: true,
        data: {
          duplicate: true,
          invoiceId: existingInvoice?.id ?? payload.external_id,
          status: existingInvoice?.status ?? "PAID",
        },
      },
    };
  }

  if (!existingInvoice) {
    return {
      httpStatus: 200,
      body: {
        ok: true,
        data: {
          duplicate: false,
          invoiceId: payload.external_id,
          status: "PENDING",
        },
      },
    };
  }

  // Monotonic guard: once PAID or REFUNDED, never transition backward!
  if (existingInvoice.status === "PAID" || existingInvoice.status === "REFUNDED") {
    return {
      httpStatus: 200,
      body: {
        ok: true,
        data: {
          duplicate: true,
          invoiceId: existingInvoice.id,
          status: existingInvoice.status,
        },
      },
    };
  }

  const nowMs = Date.now();

  if (payload.status === "PAID" || payload.status === "SETTLED") {
    const methodLabel =
      payload.payment_channel && payload.payment_method
        ? `${payload.payment_method} (${payload.payment_channel})`
        : (payload.payment_channel ?? payload.payment_method ?? "Xendit");

    const paidAtMs = payload.paid_at ? new Date(payload.paid_at).getTime() : nowMs;
    const updatedInvoice = await upsertInvoice({
      ...existingInvoice,
      status: "PAID",
      paidAt: Number.isFinite(paidAtMs) ? paidAtMs : nowMs,
      paymentMethod: methodLabel,
      updatedAt: nowMs,
    });

    const enrollment = await getEnrollmentById(existingInvoice.enrollmentId);
    if (enrollment && enrollment.status !== "CANCELLED") {
      await upsertEnrollment({
        ...enrollment,
        status: "ACTIVE",
        updatedAt: nowMs,
      });
    }

    const payer = await getUserById(existingInvoice.payerUserId);
    if (payer) {
      await sendPaymentReceiptEmail({
        to: payer.email,
        payerName: payer.name,
        studentName: updatedInvoice.studentName,
        programName: getLocalizedText(updatedInvoice.programName, updatedInvoice.locale),
        period: updatedInvoice.period,
        amountFormatted: formatIDR(updatedInvoice.amount, updatedInvoice.locale),
        paymentMethod: methodLabel,
        invoiceId: updatedInvoice.id,
        locale: updatedInvoice.locale,
      });
    }

    return {
      httpStatus: 200,
      body: {
        ok: true,
        data: {
          duplicate: false,
          invoiceId: updatedInvoice.id,
          status: "PAID",
        },
      },
    };
  }

  if (payload.status === "EXPIRED") {
    const updatedInvoice = await upsertInvoice({
      ...existingInvoice,
      status: "EXPIRED",
      updatedAt: nowMs,
    });

    return {
      httpStatus: 200,
      body: {
        ok: true,
        data: {
          duplicate: false,
          invoiceId: updatedInvoice.id,
          status: "EXPIRED",
        },
      },
    };
  }

  return {
    httpStatus: 200,
    body: {
      ok: true,
      data: {
        duplicate: false,
        invoiceId: existingInvoice.id,
        status: existingInvoice.status,
      },
    },
  };
}

export async function markInvoicePaidManually(
  adminUserId: string,
  input: MarkManualPaymentInput,
): Promise<ActionResult<Invoice>> {
  const existing = await getInvoiceById(input.invoiceId);
  if (!existing) {
    return {
      ok: false,
      error: {
        code: "INVOICE_NOT_FOUND",
        message: input.locale === "en" ? "Invoice not found." : "Tagihan tidak ditemukan.",
      },
    };
  }

  if (existing.status === "PAID") {
    return { ok: true, data: existing };
  }

  const nowMs = Date.now();
  const methodLabel =
    input.paymentMethod === "CASH" ? "Manual: Cash (Branch)" : "Manual: Bank Transfer";

  const updated = await upsertInvoice({
    ...existing,
    status: "PAID",
    paidAt: nowMs,
    paymentMethod: methodLabel,
    manualNote: input.manualNote,
    updatedAt: nowMs,
  });

  const enrollment = await getEnrollmentById(existing.enrollmentId);
  if (enrollment && enrollment.status !== "CANCELLED") {
    await upsertEnrollment({
      ...enrollment,
      status: "ACTIVE",
      updatedAt: nowMs,
    });
  }

  await recordBillingAudit({
    id: `aud-${nanoid(10)}`,
    actorUserId: adminUserId,
    action: "MANUAL_PAYMENT",
    invoiceId: updated.id,
    note: `${methodLabel}: ${input.manualNote}`,
    createdAt: nowMs,
  });

  return { ok: true, data: updated };
}

export interface MonthlyBillingRunSummary {
  invoicesGenerated: number;
  remindersDispatched: number;
  enrollmentsFlaggedOverdue: number;
}

/**
 * Daily cron job (07:00 WIB / 00:00 UTC):
 * 1. Idempotently generates next month's YYYY-MM invoice N days before billingDay (default 7).
 * 2. Sends H-3, H-1, DUE, and OVERDUE+3 reminders idempotently.
 * 3. Flags enrollments PAYMENT_OVERDUE past the 7-day grace period.
 */
export async function runMonthlyBillingCycle(
  nowDate: Date = new Date(),
  leadDays = 7,
  graceDays = 7,
): Promise<MonthlyBillingRunSummary> {
  const [enrollments, invoices, allPackages, settings] = await Promise.all([
    getAllEnrollments(),
    getAllInvoices(),
    getAllPackages(),
    getBusinessSettings(),
  ]);

  const packageMap = new Map(allPackages.map((p) => [p.id, p]));
  let invoicesGenerated = 0;
  let remindersDispatched = 0;
  let enrollmentsFlaggedOverdue = 0;

  const nowMs = nowDate.getTime();
  const nextMonthDate = new Date(
    Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth(), nowDate.getUTCDate() + leadDays),
  );
  const targetPeriod = formatBillingPeriod(nextMonthDate);

  // 1. Generate upcoming recurring invoices idempotently per enrollment + YYYY-MM
  for (const enrollment of enrollments) {
    if (enrollment.status !== "ACTIVE") continue;

    const dueCandidate = new Date(
      Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth(), enrollment.billingDay, 12, 0, 0),
    );
    if (dueCandidate.getTime() < nowMs) {
      dueCandidate.setUTCMonth(dueCandidate.getUTCMonth() + 1);
    }

    const daysUntilDue = (dueCandidate.getTime() - nowMs) / (1000 * 60 * 60 * 24);
    if (daysUntilDue > leadDays) continue;

    const period = formatBillingPeriod(dueCandidate);
    const alreadyExists = await getInvoiceByEnrollmentPeriod(enrollment.id, period);
    if (alreadyExists) continue;

    const [user, program] = await Promise.all([
      getUserById(enrollment.payerUserId),
      getProgramBySlug(enrollment.programSlug),
    ]);
    const pkg = packageMap.get(enrollment.packageId);
    if (!user || !program || !pkg) continue;

    const userEnrollments = await getEnrollmentsByUser(user.id);
    const otherEnrollments = userEnrollments.filter((e) => e.id !== enrollment.id);
    const { discountIdr, discountReason } = computeEnrollmentDiscount({
      existingEnrollments: otherEnrollments,
      studentName: enrollment.studentName,
      programSlug: enrollment.programSlug,
      subtotalIdr: pkg.priceMonthly,
      settings,
    });
    const totalAmount = Math.max(pkg.priceMonthly - discountIdr, 0);
    const invoiceId = `inv-${nanoid(10)}`;
    const programLabel = getLocalizedText(program.name, enrollment.locale);
    const packageLabel = getLocalizedText(pkg.name, enrollment.locale);

    const xendit = await createXenditInvoice({
      invoiceId,
      amountIdr: totalAmount,
      payerEmail: user.email,
      customerName: user.name,
      customerPhone: user.phone,
      description: `${programLabel} (${packageLabel}, ${period})`,
      itemName: `${programLabel} (${packageLabel})`,
      locale: enrollment.locale,
    });

    await upsertInvoice({
      id: invoiceId,
      enrollmentId: enrollment.id,
      payerUserId: user.id,
      studentName: enrollment.studentName,
      programName: program.name,
      packageName: pkg.name,
      period,
      subtotalIdr: pkg.priceMonthly,
      discountIdr,
      discountReason,
      lateFeeIdr: 0,
      amount: totalAmount,
      currency: "IDR",
      status: "PENDING",
      dueDateIso: dueCandidate.toISOString(),
      xenditInvoiceId: xendit.xenditInvoiceId,
      xenditUrl: xendit.invoiceUrl,
      paidAt: null,
      paymentMethod: null,
      manualNote: null,
      remindersSent: [],
      locale: enrollment.locale,
      createdAt: nowMs,
      updatedAt: nowMs,
    });

    await sendInvoiceEmail({
      to: user.email,
      payerName: user.name,
      studentName: enrollment.studentName,
      programName: programLabel,
      period: targetPeriod,
      amountFormatted: formatIDR(totalAmount, enrollment.locale),
      invoiceId,
      payUrl: xendit.invoiceUrl,
      locale: enrollment.locale,
    });

    invoicesGenerated += 1;
  }

  // 2. Reminders (H-3, H-1, DUE, OVERDUE+3) + Overdue flagging past grace period
  for (const invoice of invoices) {
    if (invoice.status !== "PENDING" && invoice.status !== "EXPIRED") continue;

    const dueMs = new Date(invoice.dueDateIso).getTime();
    const daysRemaining = Math.ceil((dueMs - nowMs) / (1000 * 60 * 60 * 24));
    let reminderTag: string | null = null;

    if (daysRemaining === 3) reminderTag = "H-3";
    else if (daysRemaining === 1) reminderTag = "H-1";
    else if (daysRemaining === 0) reminderTag = "DUE";
    else if (daysRemaining <= -3 && !invoice.remindersSent.includes("OVERDUE+3")) {
      reminderTag = "OVERDUE+3";
    }

    if (reminderTag && !invoice.remindersSent.includes(reminderTag)) {
      const user = await getUserById(invoice.payerUserId);
      if (user) {
        await sendInvoiceEmail({
          to: user.email,
          payerName: user.name,
          studentName: invoice.studentName,
          programName: getLocalizedText(invoice.programName, invoice.locale),
          period: invoice.period,
          amountFormatted: formatIDR(invoice.amount, invoice.locale),
          invoiceId: invoice.id,
          payUrl: invoice.xenditUrl ?? "",
          locale: invoice.locale,
          reminderTag,
        });
        await upsertInvoice({
          ...invoice,
          remindersSent: [...invoice.remindersSent, reminderTag],
          updatedAt: nowMs,
        });
        remindersDispatched += 1;
      }
    }

    if (daysRemaining < -graceDays) {
      const enrollment = await getEnrollmentById(invoice.enrollmentId);
      if (enrollment && enrollment.status === "ACTIVE") {
        await upsertEnrollment({
          ...enrollment,
          status: "PAYMENT_OVERDUE",
          updatedAt: nowMs,
        });
        enrollmentsFlaggedOverdue += 1;
      }
    }
  }

  return { invoicesGenerated, remindersDispatched, enrollmentsFlaggedOverdue };
}
