import { nanoid } from "nanoid";
import type { Locale } from "@/i18n/routing";
import { getSiteUrl } from "@/lib/seo";

export const XENDIT_PAYMENT_METHODS = [
  "QRIS",
  "BCA",
  "BNI",
  "BRI",
  "MANDIRI",
  "PERMATA",
  "OVO",
  "DANA",
  "SHOPEEPAY",
  "LINKAJA",
  "CREDIT_CARD",
] as const;

export const LOCAL_DEV_WEBHOOK_TOKEN = "local_dev_xendit_webhook_token";

export function isXenditSimulatorMode(): boolean {
  return !process.env.XENDIT_SECRET_KEY && process.env.XENDIT_MODE !== "live";
}

export function getExpectedXenditWebhookToken(): string | null {
  if (process.env.XENDIT_WEBHOOK_TOKEN) {
    return process.env.XENDIT_WEBHOOK_TOKEN;
  }
  if (isXenditSimulatorMode() && process.env.VERCEL !== "1") {
    return LOCAL_DEV_WEBHOOK_TOKEN;
  }
  return null;
}

export function buildLocalizedInvoiceRedirectUrls(
  locale: Locale,
  invoiceId: string,
): { successUrl: string; failureUrl: string } {
  const siteUrl = getSiteUrl();
  const invoicesPath = locale === "en" ? "/en/portal/invoices" : "/id/portal/tagihan";
  const encodedId = encodeURIComponent(invoiceId);
  return {
    successUrl: `${siteUrl}${invoicesPath}?invoice=${encodedId}&status=success`,
    failureUrl: `${siteUrl}${invoicesPath}?invoice=${encodedId}&status=failed`,
  };
}

export interface CreateXenditInvoiceParams {
  invoiceId: string;
  amountIdr: number;
  payerEmail: string;
  customerName: string;
  customerPhone: string;
  description: string;
  itemName: string;
  locale: Locale;
  durationSeconds?: number;
}

export interface XenditInvoiceResponse {
  xenditInvoiceId: string;
  invoiceUrl: string;
  simulated: boolean;
}

export async function createXenditInvoice(
  params: CreateXenditInvoiceParams,
): Promise<XenditInvoiceResponse> {
  const secretKey = process.env.XENDIT_SECRET_KEY;
  const { successUrl, failureUrl } = buildLocalizedInvoiceRedirectUrls(
    params.locale,
    params.invoiceId,
  );

  // Live or Xendit Test API mode when XENDIT_SECRET_KEY is configured
  if (secretKey) {
    const basicAuth = Buffer.from(`${secretKey}:`).toString("base64");
    const response = await fetch("https://api.xendit.co/v2/invoices", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/json",
        "Idempotency-key": params.invoiceId,
      },
      body: JSON.stringify({
        external_id: params.invoiceId,
        amount: params.amountIdr,
        currency: "IDR",
        payer_email: params.payerEmail,
        description: params.description,
        invoice_duration: params.durationSeconds ?? 60 * 60 * 24 * 3, // 3 days
        success_redirect_url: successUrl,
        failure_redirect_url: failureUrl,
        payment_methods: [...XENDIT_PAYMENT_METHODS],
        customer: {
          given_names: params.customerName,
          email: params.payerEmail,
          mobile_number: params.customerPhone,
        },
        items: [
          {
            name: params.itemName,
            quantity: 1,
            price: params.amountIdr,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => "");
      throw new Error(`Xendit create invoice failed (${response.status}): ${errBody}`);
    }

    const data = (await response.json()) as { id: string; invoice_url: string };
    return {
      xenditInvoiceId: data.id,
      invoiceUrl: data.invoice_url,
      simulated: false,
    };
  }

  // Local test-mode simulator (when Xendit keys are not yet configured)
  const simulatedId = `xnd_sim_${nanoid(12)}`;
  const simulatorPath = `/${params.locale}/checkout-simulator/${simulatedId}?invoice=${encodeURIComponent(params.invoiceId)}`;
  return {
    xenditInvoiceId: simulatedId,
    invoiceUrl: simulatorPath,
    simulated: true,
  };
}
