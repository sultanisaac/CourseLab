import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { type DemoAccountPreset, LoginForm } from "@/components/auth/LoginForm";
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
    title: t("loginTitle"),
    description: t("loginSubtitle"),
    pathId: "/masuk",
    pathEn: "/login",
  });
}

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const existingUser = await getCurrentUser();
  if (existingUser?.emailVerifiedAt) {
    redirect({ href: getHomePathForRole(existingUser.role), locale });
  }

  const t = await getTranslations("Auth");
  const showDemo = process.env.VERCEL !== "1" || process.env.ENABLE_DEMO_LOGIN === "true";
  const demoPassword = process.env.SEED_DEMO_PASSWORD ?? "CourseLabDemo123!";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "CourseLabAdmin123!";

  const demoAccounts: DemoAccountPreset[] = showDemo
    ? [
        {
          role: "parent",
          label: `${t("roles.parent")} (Ibu Ratna)`,
          email: "parent@courselab.id",
          password: demoPassword,
        },
        {
          role: "student",
          label: `${t("roles.student")} (Kevin)`,
          email: "student@courselab.id",
          password: demoPassword,
        },
        {
          role: "tutor",
          label: `${t("roles.tutor")} (Laoshi Mei Lin)`,
          email: "tutor@courselab.id",
          password: demoPassword,
        },
        {
          role: "admin",
          label: t("roles.admin"),
          email: "admin@courselab.id",
          password: adminPassword,
        },
      ]
    : [];

  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:px-6">
      <Card>
        <CardHeader>
          <h1 className="font-heading text-brand-primary text-3xl font-bold">{t("loginTitle")}</h1>
          <p className="text-muted-foreground mt-1 text-sm">{t("loginSubtitle")}</p>
        </CardHeader>
        <CardContent>
          <LoginForm demoAccounts={demoAccounts} />
        </CardContent>
      </Card>
    </div>
  );
}
