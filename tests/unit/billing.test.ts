import { beforeEach, describe, expect, it } from "vitest";
import { buildInvoiceReceiptPdf } from "@/lib/pdf-receipt";
import type { User } from "@/lib/schemas/user";
import { resetDevSeedStateForTesting } from "@/server/bootstrap";
import { InMemoryRedisStore, setRedisForTesting } from "@/server/redis";
import { getEnrollmentById, getInvoiceById, upsertInvoice } from "@/server/repositories/billing";
import { upsertUser } from "@/server/repositories/users";
import {
  createEnrollmentWithFirstInvoice,
  markInvoicePaidManually,
  processXenditWebhook,
  runMonthlyBillingCycle,
} from "@/server/services/billing";
import {
  buildLocalizedInvoiceRedirectUrls,
  LOCAL_DEV_WEBHOOK_TOKEN,
} from "@/server/services/xendit";

const TEST_PARENT: User = {
  id: "usr-billing-parent",
  name: "Ibu Ratna",
  email: "ratna.billing@example.com",
  phone: "+6281299998888",
  passwordHash: "$2b$12$fakehashplaceholdervalue1234567890123456789012345678",
  role: "parent",
  preferredLocale: "en",
  emailVerifiedAt: Date.now(),
  createdAt: Date.now(),
};

describe("Phase 5 Xendit billing, webhooks, discounts, cron, and PDF receipts", () => {
  beforeEach(async () => {
    setRedisForTesting(new InMemoryRedisStore(), true);
    resetDevSeedStateForTesting();
    delete process.env.XENDIT_SECRET_KEY;
    delete process.env.XENDIT_WEBHOOK_TOKEN;
    delete process.env.XENDIT_MODE;
    delete process.env.VERCEL;
    delete process.env.RESEND_API_KEY;
    await upsertUser(TEST_PARENT);
  });

  it("applies sibling and multi-course discounts automatically in integer IDR", async () => {
    // 1st enrollment: no discount (850,000 IDR)
    const first = await createEnrollmentWithFirstInvoice(TEST_PARENT, {
      programSlug: "mandarin",
      packageId: "pkg-lang-group",
      studentName: "Alya",
      classId: null,
      locale: "en",
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.data.invoice.subtotalIdr).toBe(850_000);
    expect(first.data.invoice.discountIdr).toBe(0);
    expect(first.data.invoice.amount).toBe(850_000);

    // 2nd enrollment (different child -> 10% Sibling Discount = 85,000 off)
    const sibling = await createEnrollmentWithFirstInvoice(TEST_PARENT, {
      programSlug: "japanese",
      packageId: "pkg-lang-group",
      studentName: "Bima",
      classId: null,
      locale: "id",
    });
    expect(sibling.ok).toBe(true);
    if (!sibling.ok) return;
    expect(sibling.data.invoice.discountIdr).toBe(85_000);
    expect(sibling.data.invoice.discountReason).toContain("Sibling Discount");
    expect(sibling.data.invoice.amount).toBe(765_000);

    // Multi-course check (same child, different program -> 10% Multi-Course Discount)
    setRedisForTesting(new InMemoryRedisStore(), true);
    resetDevSeedStateForTesting();
    await upsertUser(TEST_PARENT);
    await createEnrollmentWithFirstInvoice(TEST_PARENT, {
      programSlug: "mandarin",
      packageId: "pkg-lang-group",
      studentName: "Alya",
      classId: null,
      locale: "id",
    });
    const multi = await createEnrollmentWithFirstInvoice(TEST_PARENT, {
      programSlug: "english",
      packageId: "pkg-lang-group",
      studentName: "Alya",
      classId: null,
      locale: "id",
    });
    expect(multi.ok).toBe(true);
    if (multi.ok) {
      expect(multi.data.invoice.discountIdr).toBe(85_000);
      expect(multi.data.invoice.discountReason).toContain("Multi-Course Discount");
    }
  });

  it("rejects unauthorized webhooks, processes PAID idempotently, and blocks monotonic regressions", async () => {
    const created = await createEnrollmentWithFirstInvoice(TEST_PARENT, {
      programSlug: "mandarin",
      packageId: "pkg-lang-group",
      studentName: "Alya",
      classId: null,
      locale: "en",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const { invoice, enrollment } = created.data;

    // 1. Invalid token -> 401
    const unauth = await processXenditWebhook(
      {
        id: invoice.xenditInvoiceId,
        external_id: invoice.id,
        status: "PAID",
        amount: invoice.amount,
      },
      "wrong-token",
    );
    expect(unauth.httpStatus).toBe(401);

    // 2. Valid PAID webhook (QRIS) -> 200, invoice PAID, enrollment ACTIVE
    const paidPayload = {
      id: invoice.xenditInvoiceId,
      external_id: invoice.id,
      status: "PAID",
      amount: invoice.amount,
      payment_method: "QR_CODE",
      payment_channel: "QRIS",
      paid_at: new Date().toISOString(),
    };

    const paidRes = await processXenditWebhook(paidPayload, LOCAL_DEV_WEBHOOK_TOKEN);
    expect(paidRes.httpStatus).toBe(200);
    expect(paidRes.body.ok).toBe(true);
    if (paidRes.body.ok) {
      expect(paidRes.body.data.duplicate).toBe(false);
      expect(paidRes.body.data.status).toBe("PAID");
    }

    const updatedInv = await getInvoiceById(invoice.id);
    const updatedEnr = await getEnrollmentById(enrollment.id);
    expect(updatedInv?.status).toBe("PAID");
    expect(updatedInv?.paymentMethod).toBe("QR_CODE (QRIS)");
    expect(updatedEnr?.status).toBe("ACTIVE");

    // 3. Duplicate PAID webhook -> 200 harmless duplicate
    const dupRes = await processXenditWebhook(paidPayload, LOCAL_DEV_WEBHOOK_TOKEN);
    expect(dupRes.httpStatus).toBe(200);
    expect(dupRes.body.ok).toBe(true);
    if (dupRes.body.ok) {
      expect(dupRes.body.data.duplicate).toBe(true);
    }

    // 4. Out-of-order EXPIRED webhook after PAID -> NEVER downgrades PAID!
    const lateExpire = await processXenditWebhook(
      {
        id: invoice.xenditInvoiceId,
        external_id: invoice.id,
        status: "EXPIRED",
        amount: invoice.amount,
      },
      LOCAL_DEV_WEBHOOK_TOKEN,
    );
    expect(lateExpire.httpStatus).toBe(200);
    const afterLateExpire = await getInvoiceById(invoice.id);
    expect(afterLateExpire?.status).toBe("PAID");
  });

  it("builds locale-preserving Xendit redirect URLs and valid PDF receipts", async () => {
    const enUrls = buildLocalizedInvoiceRedirectUrls("en", "inv-abc");
    const idUrls = buildLocalizedInvoiceRedirectUrls("id", "inv-abc");

    expect(enUrls.successUrl).toContain("/en/portal/invoices?invoice=inv-abc&status=success");
    expect(idUrls.successUrl).toContain("/id/portal/tagihan?invoice=inv-abc&status=success");

    const created = await createEnrollmentWithFirstInvoice(TEST_PARENT, {
      programSlug: "english",
      packageId: "pkg-lang-semi",
      studentName: "Alya",
      classId: null,
      locale: "id",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const manual = await markInvoicePaidManually("user-admin-1", {
      invoiceId: created.data.invoice.id,
      paymentMethod: "CASH",
      manualNote: "Tunai diterima di cabang Kemang",
      locale: "id",
    });
    expect(manual.ok).toBe(true);
    if (!manual.ok) return;

    const pdf = buildInvoiceReceiptPdf(manual.data, TEST_PARENT.name);
    const text = new TextDecoder().decode(pdf);
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text).toContain("KUITANSI PEMBAYARAN SPP RESMI");
    expect(text).toContain(manual.data.id);
    expect(text).toContain("%%EOF");
  });

  it("generates recurring monthly invoices idempotently and flags overdue enrollments", async () => {
    const created = await createEnrollmentWithFirstInvoice(TEST_PARENT, {
      programSlug: "mandarin",
      packageId: "pkg-lang-group",
      studentName: "Alya",
      classId: null,
      locale: "en",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    // Mark first invoice paid -> enrollment ACTIVE (billingDay = 25)
    await markInvoicePaidManually("user-admin-1", {
      invoiceId: created.data.invoice.id,
      paymentMethod: "BANK_TRANSFER",
      manualNote: "Initial transfer verified",
      locale: "en",
    });

    // Run monthly billing on 2027-02-20 (5 days before billingDay 25 -> generates 2027-02 invoice!)
    const feb20 = new Date("2027-02-20T00:00:00.000Z");
    const run1 = await runMonthlyBillingCycle(feb20);
    expect(run1.invoicesGenerated).toBe(1);

    // Second run on the same day is 100% idempotent (0 duplicates)
    const run2 = await runMonthlyBillingCycle(feb20);
    expect(run2.invoicesGenerated).toBe(0);

    // Force an invoice past grace period -> flags enrollment PAYMENT_OVERDUE
    const inv = await getInvoiceById(created.data.invoice.id);
    if (inv) {
      await upsertInvoice({
        ...inv,
        status: "PENDING",
        dueDateIso: new Date("2027-02-01T00:00:00.000Z").toISOString(),
      });
    }
    const overdueRun = await runMonthlyBillingCycle(new Date("2027-02-15T00:00:00.000Z"));
    expect(overdueRun.enrollmentsFlaggedOverdue).toBe(1);
    const enr = await getEnrollmentById(created.data.enrollment.id);
    expect(enr?.status).toBe("PAYMENT_OVERDUE");
  });
});
