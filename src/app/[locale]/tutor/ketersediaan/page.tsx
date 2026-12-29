import { getTranslations, setRequestLocale } from "next-intl/server";
import { AvailabilityEditorForm } from "@/components/tutor/TutorClientForms";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { Locale } from "@/i18n/routing";
import { requireRole } from "@/server/auth/session";
import { getTutorAvailability } from "@/server/repositories";

export const dynamic = "force-dynamic";

export default async function TutorAvailabilityPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const { user } = await requireRole(["tutor", "admin"], locale);
  const [tTutor, availability] = await Promise.all([
    getTranslations("Portals.tutor"),
    getTutorAvailability(user.id),
  ]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <h1 className="font-heading text-brand-primary text-2xl font-bold">
            {tTutor("availabilityTitle")}
          </h1>
        </CardHeader>
        <CardContent>
          <AvailabilityEditorForm initialBlocks={availability.blocks} />
        </CardContent>
      </Card>
    </div>
  );
}
