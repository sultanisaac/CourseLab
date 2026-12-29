import { getTranslations, setRequestLocale } from "next-intl/server";
import { SessionFeedbackForm } from "@/components/tutor/TutorClientForms";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Locale } from "@/i18n/routing";
import { requireRole } from "@/server/auth/session";
import { getAllStudents, getClassById } from "@/server/repositories";

export const dynamic = "force-dynamic";

export default async function TutorClassSessionPage({
  params,
}: {
  params: Promise<{ locale: string; sessionId: string }>;
}) {
  const { locale, sessionId } = (await params) as { locale: Locale; sessionId: string };
  setRequestLocale(locale);

  await requireRole(["tutor", "admin"], locale);
  const [tTutor, cls, students] = await Promise.all([
    getTranslations("Portals.tutor"),
    getClassById(sessionId),
    getAllStudents(),
  ]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <h1 className="font-heading text-brand-primary text-2xl font-bold">
            {tTutor("sessionFeedbackTitle")}
          </h1>
          <CardTitle className="text-muted-foreground text-base">
            {cls ? `${cls.level} (${cls.startTime}–${cls.endTime} WIB)` : sessionId}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <SessionFeedbackForm
            sessionId={sessionId}
            classId={cls?.id ?? sessionId}
            programId={cls?.programId ?? "prog-mandarin"}
            programSlug={cls?.programSlug ?? "mandarin"}
            students={students}
          />
        </CardContent>
      </Card>
    </div>
  );
}
