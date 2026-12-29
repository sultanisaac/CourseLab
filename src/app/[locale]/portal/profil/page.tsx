import { getTranslations, setRequestLocale } from "next-intl/server";
import { LogoutButtons } from "@/components/auth/LogoutButtons";
import { ProfileUpdateForm } from "@/components/portal/PortalClientForms";
import { PrivacyControls } from "@/components/portal/PrivacyControls";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Locale } from "@/i18n/routing";
import { requireUser } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export default async function PortalProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const { user } = await requireUser(locale);
  const tPortals = await getTranslations("Portals");

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-brand-primary text-2xl">{tPortals("profileTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-8">
          <ProfileUpdateForm
            initialName={user.name}
            initialPhone={user.phone}
            initialPreferredLocale={user.preferredLocale}
          />
          <div className="border-border border-t pt-6">
            <PrivacyControls />
          </div>
          <div className="border-border border-t pt-6">
            <LogoutButtons />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
