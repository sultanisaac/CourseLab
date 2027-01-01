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

  const [tAuth, tPortals] = await Promise.all([
    getTranslations("Auth"),
    getTranslations("Portals"),
  ]);

  const demoPassword = process.env.SEED_DEMO_PASSWORD ?? "CourseLabDemo123!";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "CourseLabAdmin123!";

  const demoAccounts: DemoAccountPreset[] = [
    {
      role: "parent",
      badge: tAuth("roles.parent"),
      label: "Ibu Ratna Wijaya",
      description: tPortals("quickLoginRoles.parent"),
      email: "parent@courselab.id",
      password: demoPassword,
    },
    {
      role: "student",
      badge: tAuth("roles.student"),
      label: "Kevin Pratama",
      description: tPortals("quickLoginRoles.student"),
      email: "student@courselab.id",
      password: demoPassword,
    },
    {
      role: "tutor",
      badge: tAuth("roles.tutor"),
      label: "Laoshi Mei Lin",
      description: tPortals("quickLoginRoles.tutor"),
      email: "tutor@courselab.id",
      password: demoPassword,
    },
    {
      role: "admin",
      badge: tAuth("roles.admin"),
      label: "CourseLab Admin",
      description: tPortals("quickLoginRoles.admin"),
      email: "admin@courselab.id",
      password: adminPassword,
    },
  ];

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <Card>
        <CardHeader>
          <h1 className="font-heading text-brand-primary text-3xl font-bold">
            {tAuth("loginTitle")}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">{tAuth("loginSubtitle")}</p>
        </CardHeader>
        <CardContent>
          <LoginForm demoAccounts={demoAccounts} />
        </CardContent>
      </Card>
    </div>
  );
}
