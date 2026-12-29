import { getTranslations, setRequestLocale } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Locale } from "@/i18n/routing";
import { requireRole } from "@/server/auth/session";
import { getAllEnrollments, getAllStudents } from "@/server/repositories";

export const dynamic = "force-dynamic";

export default async function AdminStudentsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  await requireRole(["admin"], locale);
  const [tNav, students, enrollments] = await Promise.all([
    getTranslations("Portals.nav"),
    getAllStudents(),
    getAllEnrollments(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="font-heading text-brand-primary text-3xl font-bold">
        {tNav("adminStudents")}
      </h1>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {students.map((stu) => (
          <Card key={stu.id}>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-lg">{stu.name}</CardTitle>
              <Badge variant="secondary">{stu.schoolLevel}</Badge>
            </CardHeader>
            <CardContent className="text-text-body text-sm">
              <p>DOB: {stu.birthDate}</p>
              <p className="text-muted-foreground mt-1 text-xs">
                Interests: {stu.languagesOfInterest.join(", ") || "None"}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {enrollments.length > 0 && (
        <section className="mt-10">
          <h2 className="font-heading text-text-strong text-2xl font-bold">Enrollments</h2>
          <div className="mt-4 space-y-3">
            {enrollments.map((enr) => (
              <Card key={enr.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="text-text-strong font-semibold">
                    {enr.studentName} • {enr.programSlug}
                  </span>
                  <Badge variant={enr.status === "ACTIVE" ? "success" : "secondary"}>
                    {enr.status}
                  </Badge>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
