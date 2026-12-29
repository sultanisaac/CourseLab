import { getTranslations, setRequestLocale } from "next-intl/server";
import { AdminCreateClassForm } from "@/components/admin/AdminCrudForms";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Locale } from "@/i18n/routing";
import { formatDayOfWeek } from "@/lib/format";
import { requireRole } from "@/server/auth/session";
import { getAllBranches, getAllClasses, getAllPrograms, getAllTutors } from "@/server/repositories";

export const dynamic = "force-dynamic";

export default async function AdminClassesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  await requireRole(["admin"], locale);
  const [tAdmin, classes, programs, tutors, branches] = await Promise.all([
    getTranslations("Portals.admin"),
    getAllClasses(),
    getAllPrograms(),
    getAllTutors(),
    getAllBranches(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <h1 className="font-heading text-brand-primary text-2xl font-bold">
            {tAdmin("addClassTitle")}
          </h1>
        </CardHeader>
        <CardContent>
          <AdminCreateClassForm programs={programs} tutors={tutors} branches={branches} />
        </CardContent>
      </Card>

      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {classes.map((cls) => (
          <Card key={cls.id}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <Badge variant="secondary">{cls.programSlug}</Badge>
                <Badge variant="success">
                  {cls.seatsTaken}/{cls.capacity} seats
                </Badge>
              </div>
              <CardTitle className="mt-2 text-lg">{cls.level}</CardTitle>
            </CardHeader>
            <CardContent className="text-text-body text-sm">
              {formatDayOfWeek(cls.dayOfWeek, locale)} • {cls.startTime}–{cls.endTime} WIB (
              {cls.delivery})
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
