import { getTranslations, setRequestLocale } from "next-intl/server";
import { LogoutButtons } from "@/components/auth/LogoutButtons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatIDR } from "@/lib/format";
import { requireRole } from "@/server/auth/session";
import {
  getAllEnrollments,
  getAllInvoices,
  getAllStudents,
  getAllTrialBookings,
} from "@/server/repositories";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const { user } = await requireRole(["admin"], locale);
  const [tAuth, tAdmin, tTrials, tBilling, trials, invoices, students, enrollments] =
    await Promise.all([
      getTranslations("Auth"),
      getTranslations("Portals.admin"),
      getTranslations("AdminTrials"),
      getTranslations("Billing.admin"),
      getAllTrialBookings(),
      getAllInvoices(),
      getAllStudents(),
      getAllEnrollments(),
    ]);

  const convertedCount = trials.filter((t) => t.status === "CONVERTED").length;
  const conversionRate = trials.length > 0 ? Math.round((convertedCount / trials.length) * 100) : 0;
  const paidInvoices = invoices.filter((inv) => inv.status === "PAID");
  const unpaidInvoices = invoices.filter((inv) => inv.status === "PENDING");
  const mrr = paidInvoices.reduce((sum, inv) => sum + inv.amount, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="default">{tAuth(`roles.${user.role}`)}</Badge>
          <h1 className="font-heading text-brand-primary mt-2 text-3xl font-bold">
            {tAuth("adminTitle")}
          </h1>
          <p className="text-muted-foreground text-sm">
            {tAuth("portalWelcome", { name: user.name })}
          </p>
        </div>
        <LogoutButtons />
      </div>

      {/* KPIs */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {tAdmin("kpiTrials")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-heading text-brand-primary text-3xl font-bold">{trials.length}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {tAdmin("kpiConversion")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-heading text-3xl font-bold text-[#14532D]">{conversionRate}%</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {tAdmin("kpiStudents")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-heading text-brand-primary text-3xl font-bold">
              {students.length + enrollments.length}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {tAdmin("kpiMrr")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-heading text-brand-primary text-xl font-bold">
              {formatIDR(mrr, locale)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {tAdmin("kpiOverdue")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-heading text-brand-secondary text-3xl font-bold">
              {unpaidInvoices.length}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Action Cards */}
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Card className="bg-surface-tint/50">
          <CardHeader>
            <CardTitle>{tTrials("title")}</CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/admin/trial">{tTrials("title")}</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-surface-tint/50">
          <CardHeader>
            <CardTitle>{tBilling("title")}</CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/admin/tagihan">{tBilling("title")}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
