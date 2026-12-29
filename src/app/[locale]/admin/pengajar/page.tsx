import { getTranslations, setRequestLocale } from "next-intl/server";
import { AdminCreateTutorForm } from "@/components/admin/AdminCrudForms";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Locale } from "@/i18n/routing";
import { getLocalizedText } from "@/lib/schemas/common";
import { requireRole } from "@/server/auth/session";
import { getAllTutors } from "@/server/repositories";

export const dynamic = "force-dynamic";

export default async function AdminTutorsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  await requireRole(["admin"], locale);
  const [tAdmin, tutors] = await Promise.all([getTranslations("Portals.admin"), getAllTutors()]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <h1 className="font-heading text-brand-primary text-2xl font-bold">
            {tAdmin("addTutorTitle")}
          </h1>
        </CardHeader>
        <CardContent>
          <AdminCreateTutorForm />
        </CardContent>
      </Card>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tutors.map((tutor) => (
          <Card key={tutor.id}>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base">{tutor.name}</CardTitle>
                {tutor.isNativeSpeaker && <Badge variant="secondary">Native</Badge>}
              </div>
              <p className="text-muted-foreground font-mono text-xs">slug: {tutor.slug}</p>
            </CardHeader>
            <CardContent className="text-text-body space-y-2 text-xs">
              <p>{getLocalizedText(tutor.bio, locale)}</p>
              <p className="text-brand-primary font-semibold">
                {tutor.languages.join(", ")} • {tutor.experienceYears} yrs
              </p>
              {tutor.certifications.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {tutor.certifications.map((cert) => (
                    <Badge key={cert} variant="outline">
                      {cert}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
