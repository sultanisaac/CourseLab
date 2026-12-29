import { Bell, Calendar, CreditCard, LineChart, TrendingUp } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LogoutButtons } from "@/components/auth/LogoutButtons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatDayOfWeek, formatIDR } from "@/lib/format";
import { getLocalizedText } from "@/lib/schemas/common";
import { getAuthorizedStudentsForUser } from "@/server/auth/authorize";
import { requireUser } from "@/server/auth/session";
import {
  getAllAnnouncements,
  getAllClasses,
  getAttendanceByStudent,
  getInvoicesByUser,
  getProgressByStudent,
} from "@/server/repositories";

export const dynamic = "force-dynamic";

export default async function PortalPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ child?: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  const { child: childParam } = await searchParams;
  setRequestLocale(locale);

  const { user } = await requireUser(locale);

  const [tAuth, tPortals, students, invoices, announcements, allClasses] = await Promise.all([
    getTranslations("Auth"),
    getTranslations("Portals"),
    getAuthorizedStudentsForUser(user),
    getInvoicesByUser(user.id),
    getAllAnnouncements({ activeOnly: true }),
    getAllClasses(),
  ]);

  const activeStudent =
    (childParam ? students.find((s) => s.id === childParam) : undefined) ?? students[0] ?? null;

  const [progressList, attendance] = activeStudent
    ? await Promise.all([
        getProgressByStudent(activeStudent.id),
        getAttendanceByStudent(activeStudent.id),
      ])
    : [[], []];

  const primaryProgress = progressList[0] ?? null;
  const presentCount = attendance.filter(
    (a) => a.status === "present" || a.status === "late",
  ).length;
  const attendancePct =
    attendance.length > 0 ? Math.round((presentCount / attendance.length) * 100) : 100;
  const unpaidInvoices = invoices.filter((inv) => inv.status === "PENDING");
  const unpaidTotal = unpaidInvoices.reduce((sum, inv) => sum + inv.amount, 0);
  const nextClass =
    (primaryProgress
      ? allClasses.find((c) => c.programSlug === primaryProgress.programSlug)
      : allClasses[0]) ?? null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge variant="secondary">{tAuth(`roles.${user.role}`)}</Badge>
          <h1 className="font-heading text-brand-primary mt-2 text-3xl font-bold">
            {tAuth("portalWelcome", { name: user.name })}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Multi-child switcher for Parents */}
          {students.length > 1 && (
            <div className="flex flex-wrap items-center gap-2" data-testid="child-switcher">
              <span className="text-brand-primary text-xs font-bold uppercase">
                {tPortals("studentSwitcherLabel")}
              </span>
              {students.map((stu) => (
                <Button
                  key={stu.id}
                  size="sm"
                  variant={activeStudent?.id === stu.id ? "default" : "outline"}
                  asChild
                >
                  <Link href={{ pathname: "/portal", query: { child: stu.id } }}>{stu.name}</Link>
                </Button>
              ))}
            </div>
          )}
          <LogoutButtons />
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-sm font-medium">
              {tPortals("upcomingClassTitle")}
            </CardTitle>
            <Calendar className="text-brand-primary h-4 w-4" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            {nextClass ? (
              <>
                <p className="font-heading text-text-strong text-lg font-bold">{nextClass.level}</p>
                <p className="text-muted-foreground text-xs">
                  {formatDayOfWeek(nextClass.dayOfWeek, locale)} • {nextClass.startTime} WIB
                </p>
              </>
            ) : (
              <p className="text-muted-foreground text-sm">None</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-sm font-medium">
              {tPortals("attendanceRateTitle")}
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            <p className="font-heading text-brand-primary text-3xl font-bold">{attendancePct}%</p>
            <p className="text-muted-foreground text-xs">{activeStudent?.name ?? user.name}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-sm font-medium">
              {tPortals("currentLevelTitle")}
            </CardTitle>
            <LineChart className="text-brand-primary h-4 w-4" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            <p className="font-heading text-brand-primary text-2xl font-bold">
              {primaryProgress?.currentLevel ?? "N/A"}
            </p>
            {primaryProgress && (
              <p className="text-muted-foreground text-xs">
                → {primaryProgress.targetLevel} ({primaryProgress.levelProgressPercent}%)
              </p>
            )}
          </CardContent>
        </Card>

        <Card className={unpaidInvoices.length > 0 ? "border-brand-secondary/40" : ""}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-muted-foreground text-sm font-medium">
              {tPortals("unpaidInvoicesTitle")}
            </CardTitle>
            <CreditCard className="text-brand-secondary h-4 w-4" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            <p className="font-heading text-text-strong text-2xl font-bold">
              {unpaidInvoices.length > 0 ? formatIDR(unpaidTotal, locale) : "0"}
            </p>
            <Link
              href="/portal/tagihan"
              className="text-brand-primary mt-1 inline-block text-xs font-semibold underline"
            >
              {tPortals("nav.invoices")} →
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Announcements */}
      {announcements.length > 0 && (
        <section className="mt-10">
          <h2 className="font-heading text-brand-primary flex items-center gap-2 text-xl font-bold">
            <Bell className="h-5 w-5" aria-hidden="true" />
            {tPortals("announcementsTitle")}
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {announcements.map((ann) => (
              <Card key={ann.id} className="bg-surface-tint/50">
                <CardHeader>
                  <CardTitle className="text-base">{getLocalizedText(ann.title, locale)}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-text-body text-sm">{getLocalizedText(ann.body, locale)}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
