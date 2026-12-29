import { Calendar, Video } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RescheduleForm } from "@/components/portal/PortalClientForms";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Locale } from "@/i18n/routing";
import { formatDayOfWeek } from "@/lib/format";
import { getAuthorizedStudentsForUser } from "@/server/auth/authorize";
import { requireUser } from "@/server/auth/session";
import {
  getAllClasses,
  getBusinessSettings,
  getRescheduleRequestsByUser,
} from "@/server/repositories";

export const dynamic = "force-dynamic";

export default async function PortalSchedulePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const { user } = await requireUser(locale);
  const [tPortals, students, classes, settings, reschedules] = await Promise.all([
    getTranslations("Portals"),
    getAuthorizedStudentsForUser(user),
    getAllClasses(),
    getBusinessSettings(),
    getRescheduleRequestsByUser(user.id),
  ]);

  const activeStudent = students[0] ?? null;
  const studentClasses = classes.slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="font-heading text-brand-primary text-3xl font-bold">
        {tPortals("nav.schedule")}
      </h1>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {studentClasses.map((cls) => (
          <Card key={cls.id}>
            <CardHeader>
              <Badge variant="secondary" className="w-fit uppercase">
                {cls.delivery}
              </Badge>
              <CardTitle className="mt-2 text-lg">{cls.level}</CardTitle>
            </CardHeader>
            <CardContent className="text-text-body space-y-3 text-sm">
              <p className="text-text-strong flex items-center gap-2 font-medium">
                <Calendar className="text-brand-primary h-4 w-4" aria-hidden="true" />
                {formatDayOfWeek(cls.dayOfWeek, locale)} • {cls.startTime}–{cls.endTime} WIB
              </p>
              {cls.delivery !== "offline" && (
                <p className="text-brand-primary inline-flex items-center gap-1.5 text-xs font-semibold">
                  <Video className="h-4 w-4" aria-hidden="true" />
                  {tPortals("joinOnlineLink")}
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {activeStudent && studentClasses[0] && (
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>{tPortals("rescheduleTitle")}</CardTitle>
            <p className="text-muted-foreground text-xs">
              {tPortals("reschedulePolicyNote", { hours: settings.rescheduleWindowHours })}
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <RescheduleForm studentId={activeStudent.id} classId={studentClasses[0].id} />

            {reschedules.length > 0 && (
              <div className="border-border border-t pt-4">
                <h2 className="font-heading text-text-strong text-base font-bold">
                  {tPortals("rescheduleHistory")}
                </h2>
                <ul className="mt-3 space-y-2 text-sm">
                  {reschedules.map((r) => (
                    <li
                      key={r.id}
                      className="border-border flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2"
                    >
                      <span>
                        <strong>{r.requestedSlotNote}</strong>: {r.reason}
                      </span>
                      <Badge variant="secondary">{r.status}</Badge>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
