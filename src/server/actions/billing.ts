"use server";

import { revalidatePath } from "next/cache";
import type { Locale } from "@/i18n/routing";
import {
  CreateEnrollmentInputSchema,
  type Invoice,
  MarkManualPaymentInputSchema,
} from "@/lib/schemas/billing";
import type { ActionResult } from "@/lib/schemas/common";
import { getCurrentUser } from "../auth/session";
import { getInvoiceById } from "../repositories/billing";
import {
  createEnrollmentWithFirstInvoice,
  type EnrollmentWithInvoiceResult,
  markInvoicePaidManually,
  type MonthlyBillingRunSummary,
  processXenditWebhook,
  runMonthlyBillingCycle,
} from "../services/billing";
import {
  buildLocalizedInvoiceRedirectUrls,
  getExpectedXenditWebhookToken,
  isXenditSimulatorMode,
} from "../services/xendit";

function getLocaleFromRaw(raw: unknown): Locale {
  if (
    typeof raw === "object" &&
    raw !== null &&
    "locale" in raw &&
    (raw as { locale?: unknown }).locale === "en"
  ) {
    return "en";
  }
  return "id";
}

export async function createEnrollmentAction(
  rawInput: unknown,
): Promise<ActionResult<EnrollmentWithInvoiceResult>> {
  const locale = getLocaleFromRaw(rawInput);
  const user = await getCurrentUser();
  if (!user || !user.emailVerifiedAt) {
    return {
      ok: false,
      error: {
        code: "UNAUTHORIZED",
        message:
          locale === "en"
            ? "Please log in with a verified account to enroll."
            : "Silakan masuk dengan akun terverifikasi untuk mendaftar program.",
      },
    };
  }

  const parsed = CreateEnrollmentInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message:
          locale === "en"
            ? "Please enter a valid student name and select a program & package."
            : "Mohon isi nama siswa dan pilih program serta paket yang valid.",
      },
    };
  }

  const result = await createEnrollmentWithFirstInvoice(user, parsed.data);
  if (result.ok) {
    revalidatePath(`/${locale}/portal/tagihan`);
    revalidatePath(`/${locale}/admin/tagihan`);
  }
  return result;
}

export async function markManualPaymentAction(rawInput: unknown): Promise<ActionResult<Invoice>> {
  const locale = getLocaleFromRaw(rawInput);
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return {
      ok: false,
      error: {
        code: "FORBIDDEN",
        message: locale === "en" ? "Admin access required." : "Akses khusus Admin.",
      },
    };
  }

  const parsed = MarkManualPaymentInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message:
          locale === "en"
            ? "Please enter an audit note (at least 3 characters)."
            : "Mohon masukkan catatan audit minimal 3 karakter.",
      },
    };
  }

  const result = await markInvoicePaidManually(user.id, parsed.data);
  if (result.ok) {
    revalidatePath(`/${locale}/admin/tagihan`);
    revalidatePath(`/${locale}/portal/tagihan`);
  }
  return result;
}

export async function triggerBillingCycleAction(
  locale: Locale,
): Promise<ActionResult<MonthlyBillingRunSummary>> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return {
      ok: false,
      error: {
        code: "FORBIDDEN",
        message: locale === "en" ? "Admin access required." : "Akses khusus Admin.",
      },
    };
  }

  const summary = await runMonthlyBillingCycle();
  revalidatePath(`/${locale}/admin/tagihan`);
  return { ok: true, data: summary };
}

/**
 * Local Xendit Simulator action (strictly disabled when real XENDIT_SECRET_KEY or live mode is active).
 * Executes the exact same webhook processor (`processXenditWebhook`) with a real callback token
 * and returns the locale-preserving redirect URL.
 */
export async function simulateXenditPaymentAction(params: {
  invoiceId: string;
  outcome: "QRIS" | "VA_BCA" | "EXPIRED";
}): Promise<ActionResult<{ redirectUrl: string }>> {
  if (!isXenditSimulatorMode()) {
    return {
      ok: false,
      error: { code: "SIMULATOR_DISABLED", message: "Simulator is disabled in live Xendit mode." },
    };
  }

  const invoice = await getInvoiceById(params.invoiceId);
  if (!invoice || !invoice.xenditInvoiceId) {
    return {
      ok: false,
      error: { code: "INVOICE_NOT_FOUND", message: "Invoice not found." },
    };
  }

  const token = getExpectedXenditWebhookToken();
  const payload =
    params.outcome === "EXPIRED"
      ? {
          id: invoice.xenditInvoiceId,
          external_id: invoice.id,
          status: "EXPIRED" as const,
          amount: invoice.amount,
        }
      : {
          id: invoice.xenditInvoiceId,
          external_id: invoice.id,
          status: "PAID" as const,
          amount: invoice.amount,
          paid_amount: invoice.amount,
          payment_method: params.outcome === "QRIS" ? "QR_CODE" : "BANK_TRANSFER",
          payment_channel: params.outcome === "QRIS" ? "QRIS" : "BCA",
          paid_at: new Date().toISOString(),
        };

  const webhookResult = await processXenditWebhook(payload, token);
  if (!webhookResult.body.ok) {
    return webhookResult.body;
  }

  const { successUrl, failureUrl } = buildLocalizedInvoiceRedirectUrls(invoice.locale, invoice.id);
  const target = params.outcome === "EXPIRED" ? failureUrl : successUrl;
  // Convert to relative path so localhost port matches cleanly in dev/E2E
  const parsedUrl = new URL(target);
  return {
    ok: true,
    data: { redirectUrl: `${parsedUrl.pathname}${parsedUrl.search}` },
  };
}
