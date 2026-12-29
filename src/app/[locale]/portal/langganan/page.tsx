import { getTranslations, setRequestLocale } from "next-intl/server";
import { EnrollmentStatusButtons } from "@/components/portal/PortalClientForms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { requireUser } from "@/server/auth/session";
import { getEnrollmentsByUser } from "@/server/repositories";

export const dynamic = "force-dynamic";

export default async function PortalEnrollmentsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const { user } = await requireUser(locale);
  const [tPortals, enrollments] = await Promise.all([
    getTranslations("Portals"),
    getEnrollmentsByUser(user.id),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-brand-primary text-3xl font-bold">
          {tPortals("enrollmentsTitle")}
        </h1>
        <Button variant="cta" size="sm" asChild>
          <Link href="/portal/tagihan">+ {tPortals("nav.invoices")}</Link>
        </Button>
      </div>

      {enrollments.length === 0 ? (
        <Card className="mt-6 p-6">
          <p className="text-muted-foreground text-sm">
            No enrollments yet. Visit Invoices & Payments to enroll in a program.
          </p>
        </Card>
      ) : (
        <div className="mt-6 space-y-4">
          {enrollments.map((enr) => (
            <Card key={enr.id}>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-lg">
                    {enr.studentName} • {enr.programSlug.toUpperCase()}
                  </CardTitle>
                  <p className="text-muted-foreground text-xs">
                    Billing Day: {enr.billingDay} • Start: {enr.startDate}
                  </p>
                </div>
                <Badge variant={enr.status === "ACTIVE" ? "success" : "secondary"}>
                  {enr.status}
                </Badge>
              </CardHeader>
              <CardContent>
                <EnrollmentStatusButtons enrollmentId={enr.id} currentStatus={enr.status} />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
