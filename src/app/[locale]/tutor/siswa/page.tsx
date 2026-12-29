import { Download } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Locale } from "@/i18n/routing";
import { requireRole } from "@/server/auth/session";
import { getAllStudents, getProgressByStudent } from "@/server/repositories";

export const dynamic = "force-dynamic";

export default async function TutorStudentsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  await requireRole(["tutor", "admin"], locale);
  const [tPortals, students] = await Promise.all([getTranslations("Portals"), getAllStudents()]);

  const progressPairs = await Promise.all(
    students.map(async (s) => ({
      student: s,
      progress: (await getProgressByStudent(s.id))[0] ?? null,
    })),
  );
  const period = new Date().toISOString().slice(0, 7);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="font-heading text-brand-primary text-3xl font-bold">
        {tPortals("nav.tutorStudents")}
      </h1>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {progressPairs.map(({ student, progress }) => (
          <Card key={student.id}>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle>{student.name}</CardTitle>
                <p className="text-muted-foreground text-xs">{student.schoolLevel}</p>
              </div>
              {progress && (
                <Badge variant="secondary">
                  {progress.currentLevel} ({progress.levelProgressPercent}%)
                </Badge>
              )}
            </CardHeader>
            <CardContent className="text-text-body space-y-3 text-sm">
              <p>{progress?.tutorSummary || student.notes || "No notes yet."}</p>
              <Button variant="outline" size="sm" asChild>
                <a href={`/api/reports/${student.id}/${period}/pdf?locale=${locale}`} download>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  {tPortals("downloadReportCard")}
                </a>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
