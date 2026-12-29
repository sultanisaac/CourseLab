import { getTranslations, setRequestLocale } from "next-intl/server";
import { LogoutButtons } from "@/components/auth/LogoutButtons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatDayOfWeek } from "@/lib/format";
import { requireRole } from "@/server/auth/session";
import { getAllClasses } from "@/server/repositories";

export const dynamic = "force-dynamic";

export default async function TutorPortalPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const { user } = await requireRole(["tutor", "admin"], locale);
  const [tAuth, tTutor, classes] = await Promise.all([
    getTranslations("Auth"),
    getTranslations("Portals.tutor"),
    getAllClasses(),
  ]);

  const myClasses = classes.slice(0, 6);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="default">{tAuth(`roles.${user.role}`)}</Badge>
          <h1 className="font-heading text-brand-primary mt-2 text-3xl font-bold">
            {tAuth("tutorTitle")}
          </h1>
          <p className="text-muted-foreground text-sm">
            {tAuth("portalWelcome", { name: user.name })}
          </p>
        </div>
        <LogoutButtons />
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {myClasses.map((cls) => (
          <Card key={cls.id} className="flex flex-col justify-between">
            <CardHeader>
              <Badge variant="secondary" className="w-fit uppercase">
                {cls.delivery}
              </Badge>
              <CardTitle className="mt-2 text-lg">{cls.level}</CardTitle>
            </CardHeader>
            <CardContent className="text-text-body text-sm">
              <p className="text-text-strong font-medium">
                {formatDayOfWeek(cls.dayOfWeek, locale)} • {cls.startTime}–{cls.endTime} WIB
              </p>
              <p className="text-muted-foreground mt-1 text-xs">
                Seats: {cls.seatsTaken} / {cls.capacity}
              </p>
            </CardContent>
            <CardFooter>
              <Button size="sm" asChild className="w-full">
                <Link
                  href={{
                    pathname: "/tutor/kelas/[sessionId]",
                    params: { sessionId: cls.id },
                  }}
                >
                  {tTutor("gradeClassButton")}
                </Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
