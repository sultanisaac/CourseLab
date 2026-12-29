import { getTranslations, setRequestLocale } from "next-intl/server";
import { AdminSettingsForm } from "@/components/admin/AdminCrudForms";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { Locale } from "@/i18n/routing";
import { requireRole } from "@/server/auth/session";
import { getBusinessSettings } from "@/server/repositories";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  await requireRole(["admin"], locale);
  const [tAdmin, settings] = await Promise.all([
    getTranslations("Portals.admin"),
    getBusinessSettings(),
  ]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <h1 className="font-heading text-brand-primary text-2xl font-bold">
            {tAdmin("settingsTitle")}
          </h1>
        </CardHeader>
        <CardContent>
          <AdminSettingsForm initial={settings} />
        </CardContent>
      </Card>
    </div>
  );
}
