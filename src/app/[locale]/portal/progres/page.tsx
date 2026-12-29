import { Download } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SkillRadarChart } from "@/components/portal/SkillRadarChart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getAuthorizedStudentsForUser } from "@/server/auth/authorize";
import { requireUser } from "@/server/auth/session";
import { getAttendanceByStudent, getProgressByStudent } from "@/server/repositories";

export const dynamic = "force-dynamic";

export default async function PortalProgressPage({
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
  const [tPortals, students] = await Promise.all([
    getTranslations("Portals"),
    getAuthorizedStudentsForUser(user),
  ]);

  const activeStudent =
    (childParam ? students.find((s) => s.id === childParam) : undefined) ?? students[0] ?? null;

  const [progressList, attendance] = activeStudent
    ? await Promise.all([
        getProgressByStudent(activeStudent.id),
        getAttendanceByStudent(activeStudent.id),
      ])
    : [[], []];

  const progress = progressList[0] ?? null;
  const period = new Date().toISOString().slice(0, 7);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-brand-primary text-3xl font-bold">
            {tPortals("nav.progress")}
          </h1>
          {activeStudent && (
            <p className="text-text-body mt-1 text-sm" data-testid="active-progress-student">
              {activeStudent.name} • {activeStudent.schoolLevel}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {students.length > 1 &&
            students.map((stu) => (
              <Button
                key={stu.id}
                size="sm"
                variant={activeStudent?.id === stu.id ? "default" : "outline"}
                asChild
              >
                <Link href={{ pathname: "/portal/progres", query: { child: stu.id } }}>
                  {stu.name}
                </Link>
              </Button>
            ))}

          {activeStudent && (
            <Button variant="cta" size="sm" asChild data-testid="download-report-pdf">
              <a href={`/api/reports/${activeStudent.id}/${period}/pdf?locale=${locale}`} download>
                <Download className="h-4 w-4" aria-hidden="true" />
                {tPortals("downloadReportCard")}
              </a>
            </Button>
          )}
        </div>
      </div>

      {!progress ? (
        <Card className="mt-8 p-6">
          <p className="text-muted-foreground text-sm">No progress records yet.</p>
        </Card>
      ) : (
        <div className="mt-8 space-y-6">
          {/* Level Roadmap */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>{tPortals("levelRoadmapTitle")}</CardTitle>
                <Badge variant="default">
                  {progress.currentLevel} → {progress.targetLevel} ({progress.levelProgressPercent}
                  %)
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="bg-surface-muted h-3 w-full overflow-hidden rounded-full">
                <div
                  className="bg-brand-primary h-full rounded-full"
                  style={{ width: `${progress.levelProgressPercent}%` }}
                />
              </div>
              {progress.tutorSummary && (
                <p className="text-text-body text-sm">{progress.tutorSummary}</p>
              )}
            </CardContent>
          </Card>

          {/* Skill Radar Chart */}
          <Card>
            <CardHeader>
              <CardTitle>{tPortals("skillRadarTitle")}</CardTitle>
            </CardHeader>
            <CardContent>
              <SkillRadarChart skills={progress.skills} />
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Tutor Notes Timeline */}
            <Card>
              <CardHeader>
                <CardTitle>{tPortals("tutorNotesTitle")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {progress.notes.map((note) => (
                  <div key={note.id} className="border-border rounded-lg border p-4 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-heading text-brand-primary font-bold">
                        {note.topic}
                      </span>
                      <span className="text-muted-foreground text-xs">{note.dateIso}</span>
                    </div>
                    <p className="text-text-body mt-1.5">{note.comment}</p>
                    {note.homework && (
                      <p className="text-muted-foreground mt-1 text-xs font-medium">
                        PR / Homework: {note.homework}
                      </p>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Attendance History */}
            <Card>
              <CardHeader>
                <CardTitle>{tPortals("attendanceLogTitle")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {attendance.map((att) => (
                  <div
                    key={att.id}
                    className="border-border flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-sm"
                  >
                    <div>
                      <p className="text-text-strong font-medium">{att.dateIso}</p>
                      {att.note && <p className="text-muted-foreground text-xs">{att.note}</p>}
                    </div>
                    <Badge variant={att.status === "present" ? "success" : "secondary"}>
                      {att.status}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
