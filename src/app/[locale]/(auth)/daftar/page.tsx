import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { buildPageMetadata } from "@/lib/seo";
import { getCurrentUser, getHomePathForRole } from "@/server/auth/session";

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
    title: t("registerTitle"),
    description: t("registerSubtitle"),
    pathId: "/daftar",
    pathEn: "/register",
  });
}

export default async function RegisterPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const existingUser = await getCurrentUser();
  if (existingUser?.emailVerifiedAt) {
    redirect({ href: getHomePathForRole(existingUser.role), locale });
  }

  const t = await getTranslations("Auth");

  return (
    <div className="mx-auto max-w-xl px-4 py-14 sm:px-6">
      <Card>
        <CardHeader>
          <h1 className="font-heading text-brand-primary text-3xl font-bold">
            {t("registerTitle")}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">{t("registerSubtitle")}</p>
        </CardHeader>
        <CardContent>
          <RegisterForm />
        </CardContent>
      </Card>
    </div>
  );
}
