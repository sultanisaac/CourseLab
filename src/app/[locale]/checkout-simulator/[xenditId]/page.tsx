import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { XenditSimulatorClient } from "@/components/billing/XenditSimulatorClient";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { Locale } from "@/i18n/routing";
import { formatIDR } from "@/lib/format";
import { getLocalizedText } from "@/lib/schemas/common";
import { getInvoiceById, getInvoiceByXenditId } from "@/server/repositories";
import { isXenditSimulatorMode } from "@/server/services/xendit";

export const dynamic = "force-dynamic";

export default async function XenditCheckoutSimulatorPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; xenditId: string }>;
  searchParams: Promise<{ invoice?: string }>;
}) {
  if (!isXenditSimulatorMode()) {
    notFound();
  }

  const { locale, xenditId } = (await params) as { locale: Locale; xenditId: string };
  const { invoice: invoiceQueryId } = await searchParams;
  setRequestLocale(locale);

  const invoice =
    (invoiceQueryId ? await getInvoiceById(invoiceQueryId) : null) ??
    (await getInvoiceByXenditId(xenditId));

  if (!invoice) {
    notFound();
  }

  const t = await getTranslations("Billing.simulator");

  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:px-6">
      <Card className="border-brand-primary/25 border-2">
        <CardHeader className="space-y-3">
          <Badge variant="secondary" className="w-fit">
            {t("badge")}
          </Badge>
          <h1 className="font-heading text-brand-primary text-3xl font-bold">{t("title")}</h1>
          <p className="text-text-body text-sm">{t("subtitle")}</p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="border-border bg-surface-tint/60 rounded-xl border p-4 text-sm">
            <p className="text-muted-foreground font-mono text-xs">
              {invoice.id} • {invoice.xenditInvoiceId}
            </p>
            <p className="text-text-strong mt-1 font-semibold">
              {getLocalizedText(invoice.programName, locale)} ({invoice.studentName})
            </p>
            <p className="font-heading text-brand-primary mt-2 text-3xl font-bold">
              {formatIDR(invoice.amount, locale)}
            </p>
          </div>

          <XenditSimulatorClient invoiceId={invoice.id} />
        </CardContent>
      </Card>
    </div>
  );
}
