import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FaqAccordion } from "@/components/marketing/FaqAccordion";
import { JsonLd } from "@/components/seo/JsonLd";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import type { FaqCategory } from "@/lib/schemas/cms";
import { buildFaqJsonLd, buildPageMetadata } from "@/lib/seo";
import { getAllFaqs } from "@/server/repositories";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "Pages.faq" });
  return buildPageMetadata({
    locale,
    title: t("title"),
    description: t("description"),
    pathId: "/faq",
    pathEn: "/faq",
  });
}

const CATEGORIES: FaqCategory[] = ["booking", "payment", "classes", "portal"];

export default async function FaqPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const t = await getTranslations("Pages.faq");
  const allFaqs = await getAllFaqs({ activeOnly: true });

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <JsonLd data={buildFaqJsonLd(allFaqs, locale)} />

      <h1 className="font-heading text-brand-primary text-4xl font-bold">{t("title")}</h1>
      <p className="text-text-body mt-2 text-base">{t("description")}</p>

      <div className="mt-10 space-y-10">
        {CATEGORIES.map((category) => {
          const items = allFaqs.filter((item) => item.category === category);
          if (items.length === 0) return null;
          return (
            <section key={category}>
              <h2 className="font-heading text-text-strong text-2xl font-bold">
                {t(`categories.${category}`)}
              </h2>
              <div className="mt-4">
                <FaqAccordion items={items} locale={locale} />
              </div>
            </section>
          );
        })}
      </div>

      <Card className="bg-surface-tint mt-12 flex flex-col items-center justify-between gap-4 p-6 sm:flex-row">
        <p className="font-heading text-brand-primary text-lg font-bold">
          {t("stillHaveQuestions")}
        </p>
        <Button asChild>
          <Link href="/kontak">{t("contactCta")}</Link>
        </Button>
      </Card>
    </div>
  );
}
