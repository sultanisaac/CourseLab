import { CheckCircle2, CreditCard, Download, Info } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { EnrollmentCheckoutForm } from "@/components/portal/EnrollmentCheckoutForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatIDR, formatJakartaDate } from "@/lib/format";
import { getLocalizedText } from "@/lib/schemas/common";
import { requireUser } from "@/server/auth/session";
import { getAllPackages, getAllPrograms, getInvoicesByUser } from "@/server/repositories";

export const dynamic = "force-dynamic";

export default async function PortalInvoicesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ invoice?: string; status?: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  const { invoice: returnedInvoiceId, status: returnedStatus } = await searchParams;
  setRequestLocale(locale);

  const { user } = await requireUser(locale);

  const [t, invoices, programs, packages] = await Promise.all([
    getTranslations("Billing"),
    getInvoicesByUser(user.id),
    getAllPrograms({ activeOnly: true }),
    getAllPackages({ activeOnly: true }),
  ]);

  // Never trust redirect URL alone as proof of payment (§8.2 item 4); check real Redis status.
  const returnedInvoice = returnedInvoiceId
    ? (invoices.find((inv) => inv.id === returnedInvoiceId) ?? null)
    : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-brand-primary text-3xl font-bold">{t("title")}</h1>
          <p className="text-text-body mt-1 text-sm">{t("subtitle")}</p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href="/portal">← Portal</Link>
        </Button>
      </div>

      {/* Return-from-checkout status notice grounded in server-verified Redis state */}
      {returnedStatus === "success" && returnedInvoice?.status === "PAID" && (
        <div
          role="status"
          data-testid="payment-verified-banner"
          className="border-status-success/30 bg-status-success/10 text-text-strong mt-6 flex items-start gap-3 rounded-xl border p-4 text-sm"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#14532D]" aria-hidden="true" />
          <p className="font-medium">{t("redirectSuccessPaid")}</p>
        </div>
      )}

      {returnedStatus === "success" && returnedInvoice && returnedInvoice.status !== "PAID" && (
        <div
          role="status"
          className="border-brand-primary/25 bg-surface-tint text-text-body mt-6 flex items-start gap-3 rounded-xl border p-4 text-sm"
        >
          <Info className="text-brand-primary mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p>{t("redirectSuccessPending")}</p>
        </div>
      )}

      {returnedStatus === "failed" && (
        <div
          role="alert"
          data-testid="payment-failed-banner"
          className="border-brand-secondary/30 bg-brand-secondary/10 text-brand-secondary-dark mt-6 rounded-xl border p-4 text-sm font-medium"
        >
          {t("redirectFailed")}
        </div>
      )}

      {/* Enroll & Generate First Invoice */}
      <div className="mt-8">
        <EnrollmentCheckoutForm
          programs={programs}
          packages={packages}
          defaultStudentName={user.name}
        />
      </div>

      {/* Invoice History */}
      <section className="mt-10">
        <h2 className="font-heading text-text-strong text-2xl font-bold">
          {t("invoicesHeading")} ({invoices.length})
        </h2>

        {invoices.length === 0 ? (
          <Card className="mt-4 p-6">
            <p className="text-muted-foreground text-sm">{t("emptyInvoices")}</p>
          </Card>
        ) : (
          <div className="mt-4 space-y-4">
            {invoices.map((inv) => (
              <Card key={inv.id} data-testid={`invoice-card-${inv.id}`}>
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
                        data-testid={`invoice-status-${inv.id}`}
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
                <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="text-text-body space-y-1 text-xs">
                    <p>{getLocalizedText(inv.packageName, locale)}</p>
                    {inv.discountIdr > 0 && inv.discountReason && (
                      <p
                        className="font-semibold text-[#14532D]"
                        data-testid={`invoice-discount-${inv.id}`}
                      >
                        {t("discountApplied", {
                          reason: inv.discountReason,
                          amount: formatIDR(inv.discountIdr, locale),
                        })}
                      </p>
                    )}
                    {inv.status === "PAID" && inv.paymentMethod ? (
                      <p className="text-muted-foreground">
                        {t("paidVia", { method: inv.paymentMethod })}
                      </p>
                    ) : (
                      <p className="text-muted-foreground">
                        {t("dueDateLabel", {
                          date: formatJakartaDate(new Date(inv.dueDateIso), locale),
                        })}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {inv.status === "PENDING" && inv.xenditUrl && (
                      <Button variant="cta" size="sm" asChild data-testid={`pay-now-${inv.id}`}>
                        <a href={inv.xenditUrl}>
                          <CreditCard className="h-4 w-4" aria-hidden="true" />
                          {t("payNowButton")}
                        </a>
                      </Button>
                    )}
                    {inv.status === "PAID" && (
                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                        data-testid={`receipt-download-${inv.id}`}
                      >
                        <a href={`/api/invoices/${inv.id}/receipt`} download>
                          <Download className="h-4 w-4" aria-hidden="true" />
                          {t("downloadReceiptButton")}
                        </a>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
