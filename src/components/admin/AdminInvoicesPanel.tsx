"use client";

import { useState, useTransition } from "react";
import { Download, RefreshCw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatIDR } from "@/lib/format";
import type { Invoice } from "@/lib/schemas/billing";
import { getLocalizedText } from "@/lib/schemas/common";
import { markManualPaymentAction, triggerBillingCycleAction } from "@/server/actions/billing";

function ManualPaymentRow({ invoice }: { invoice: Invoice }) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const t = useTranslations("Billing.admin");
  const [method, setMethod] = useState<"CASH" | "BANK_TRANSFER">("CASH");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleMarkPaid() {
    setMsg(null);
    startTransition(async () => {
      const res = await markManualPaymentAction({
        invoiceId: invoice.id,
        paymentMethod: method,
        manualNote: note,
        locale,
      });
      if (!res.ok) {
        setMsg(res.error.message);
        return;
      }
      setNote("");
      router.refresh();
    });
  }

  return (
    <div className="border-border space-y-2 border-t pt-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <select
          aria-label={t("markPaidButton")}
          value={method}
          onChange={(e) => setMethod(e.target.value as "CASH" | "BANK_TRANSFER")}
          className="border-border text-text-strong min-h-11 rounded-lg border bg-white px-3 py-2 text-sm"
        >
          <option value="CASH">{t("methodCash")}</option>
          <option value="BANK_TRANSFER">{t("methodBank")}</option>
        </select>

        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t("auditNotePlaceholder")}
          data-testid={`manual-note-${invoice.id}`}
          className="border-border text-text-strong min-h-11 flex-1 rounded-lg border bg-white px-3 py-2 text-sm"
        />

        <Button
          type="button"
          size="sm"
          disabled={isPending}
          onClick={handleMarkPaid}
          data-testid={`mark-paid-${invoice.id}`}
        >
          {t("markPaidButton")}
        </Button>
      </div>
      {msg && (
        <p role="alert" className="text-brand-secondary-dark text-xs font-medium">
          {msg}
        </p>
      )}
    </div>
  );
}

interface AdminInvoicesPanelProps {
  invoices: Invoice[];
}

export function AdminInvoicesPanel({ invoices }: AdminInvoicesPanelProps) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const t = useTranslations("Billing");
  const tAdmin = useTranslations("Billing.admin");
  const [cycleNotice, setCycleNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleRunCycle() {
    setCycleNotice(null);
    startTransition(async () => {
      const res = await triggerBillingCycleAction(locale);
      if (res.ok) {
        setCycleNotice(
          tAdmin("cycleSummary", {
            generated: res.data.invoicesGenerated,
            reminders: res.data.remindersDispatched,
            overdue: res.data.enrollmentsFlaggedOverdue,
          }),
        );
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" variant="outline" disabled={isPending} onClick={handleRunCycle}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {isPending ? tAdmin("runningCycle") : tAdmin("runCycleButton")}
        </Button>
        {cycleNotice && (
          <p role="status" className="text-sm font-medium text-[#14532D]">
            {cycleNotice}
          </p>
        )}
      </div>

      {invoices.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-muted-foreground text-sm">{tAdmin("emptyAll")}</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {invoices.map((inv) => (
            <Card key={inv.id} data-testid={`admin-invoice-${inv.id}`}>
              <CardHeader className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        inv.status === "PAID"
                          ? "success"
                          : inv.status === "PENDING"
                            ? "secondary"
                            : "accent"
                      }
                      data-testid={`admin-invoice-status-${inv.id}`}
                    >
                      {t(`statuses.${inv.status}`)}
                    </Badge>
                    <span className="text-muted-foreground font-mono text-xs">{inv.id}</span>
                    <span className="text-muted-foreground text-xs">• {inv.period}</span>
                  </div>
                  <CardTitle className="mt-2 text-lg">
                    {getLocalizedText(inv.programName, locale)} • {inv.studentName}
                  </CardTitle>
                </div>
                <p className="font-heading text-brand-primary text-2xl font-bold">
                  {formatIDR(inv.amount, locale)}
                </p>
              </CardHeader>
              <CardContent className="text-text-body space-y-3 text-sm">
                {inv.paymentMethod && (
                  <p className="text-muted-foreground text-xs">
                    {t("paidVia", { method: inv.paymentMethod })}
                    {inv.manualNote ? ` (${inv.manualNote})` : ""}
                  </p>
                )}

                {inv.status === "PAID" ? (
                  <Button variant="outline" size="sm" asChild>
                    <a href={`/api/invoices/${inv.id}/receipt`} download>
                      <Download className="h-4 w-4" aria-hidden="true" />
                      {t("downloadReceiptButton")}
                    </a>
                  </Button>
                ) : (
                  <ManualPaymentRow invoice={inv} />
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
