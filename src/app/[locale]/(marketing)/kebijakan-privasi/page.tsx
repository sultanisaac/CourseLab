import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "Pages.legal.privacy" });
  return buildPageMetadata({
    locale,
    title: t("title"),
    description: t("intro"),
    pathId: "/kebijakan-privasi",
    pathEn: "/privacy-policy",
  });
}

export default async function PrivacyPolicyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const tLegal = await getTranslations("Pages.legal");
  const t = await getTranslations("Pages.legal.privacy");

  const sections = [
    { title: t("s1Title"), body: t("s1Body") },
    { title: t("s2Title"), body: t("s2Body") },
    { title: t("s3Title"), body: t("s3Body") },
    { title: t("s4Title"), body: t("s4Body") },
  ];

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-heading text-brand-primary text-3xl font-bold sm:text-4xl">
        {t("title")}
      </h1>
      <p className="text-muted-foreground mt-2 text-xs">{tLegal("lastUpdated")}</p>
      <p className="text-text-body mt-6 text-base leading-relaxed">{t("intro")}</p>

      <div className="border-border mt-8 space-y-6 border-t pt-6">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="font-heading text-text-strong text-xl font-bold">{section.title}</h2>
            <p className="text-text-body mt-2 text-sm leading-relaxed">{section.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
