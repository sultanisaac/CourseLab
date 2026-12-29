import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "Auth" });
  return buildPageMetadata({
    locale,
    title: t("resetTitle"),
    description: t("resetSubtitle"),
    pathId: "/reset-password",
    pathEn: "/reset-password",
  });
}

export default async function ResetPasswordPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  const { token } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("Auth");

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <Card>
        <CardHeader>
          <h1 className="font-heading text-brand-primary text-3xl font-bold">{t("resetTitle")}</h1>
          <p className="text-muted-foreground mt-1 text-sm">{t("resetSubtitle")}</p>
        </CardHeader>
        <CardContent>
          {token && token.trim().length >= 32 ? (
            <ResetPasswordForm token={token.trim()} />
          ) : (
            <div className="space-y-4">
              <p className="text-brand-secondary-dark text-sm">{t("verifyErrorTitle")}</p>
              <Button variant="outline" asChild>
                <Link href="/lupa-password">{t("forgotTitle")}</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
