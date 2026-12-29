import { getTranslations, setRequestLocale } from "next-intl/server";
import { AdminCreateProgramForm } from "@/components/admin/AdminCrudForms";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgramIcon } from "@/components/ui/CountryFlag";
import type { Locale } from "@/i18n/routing";
import { getLocalizedText } from "@/lib/schemas/common";
import { requireRole } from "@/server/auth/session";
import { getAllPrograms } from "@/server/repositories";

export const dynamic = "force-dynamic";

export default async function AdminProgramsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  await requireRole(["admin"], locale);
  const [tAdmin, programs] = await Promise.all([
    getTranslations("Portals.admin"),
    getAllPrograms(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <h1 className="font-heading text-brand-primary text-2xl font-bold">
            {tAdmin("addProgramTitle")}
          </h1>
        </CardHeader>
        <CardContent>
          <AdminCreateProgramForm />
        </CardContent>
      </Card>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {programs.map((program) => (
          <Card key={program.id}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <ProgramIcon
                  slug={program.slug}
                  category={program.category}
                  flagEmoji={program.flagEmoji}
                  size="md"
                />
                <Badge variant="secondary">{program.category}</Badge>
              </div>
              <CardTitle className="mt-2 text-lg">
                {getLocalizedText(program.name, locale)}
              </CardTitle>
              <p className="text-muted-foreground font-mono text-xs">slug: {program.slug}</p>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}
