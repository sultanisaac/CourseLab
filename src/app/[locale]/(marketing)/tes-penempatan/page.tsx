import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PlacementQuizClient } from "@/components/booking/PlacementQuizClient";
import { Button } from "@/components/ui/button";
import { ProgramIcon } from "@/components/ui/CountryFlag";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getLocalizedText } from "@/lib/schemas/common";
import { buildPageMetadata } from "@/lib/seo";
import { getPlacementQuiz, getProgramsByCategory } from "@/server/repositories";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "Placement" });
  return buildPageMetadata({
    locale,
    title: t("title"),
    description: t("subtitle"),
    pathId: "/tes-penempatan",
    pathEn: "/placement-test",
  });
}

export default async function PlacementTestPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ bahasa?: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  const { bahasa } = await searchParams;
  setRequestLocale(locale);

  const [t, languagePrograms] = await Promise.all([
    getTranslations("Placement"),
    getProgramsByCategory("language", { activeOnly: true }),
  ]);

  const activeSlug =
    bahasa && languagePrograms.some((p) => p.slug === bahasa)
      ? bahasa
      : (languagePrograms[0]?.slug ?? "mandarin");

  const quiz = await getPlacementQuiz(activeSlug);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-heading text-brand-primary text-4xl font-bold">{t("title")}</h1>
        <p className="text-text-body mt-2 text-base">{t("subtitle")}</p>
      </div>

      {/* Language selector */}
      <div className="border-border bg-surface-tint/60 mt-8 rounded-xl border p-4">
        <p className="text-brand-primary text-xs font-bold tracking-wide uppercase">
          {t("selectLanguageLabel")}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {languagePrograms.map((program) => (
            <Button
              key={program.id}
              variant={program.slug === activeSlug ? "default" : "outline"}
              size="sm"
              asChild
            >
              <Link href={{ pathname: "/tes-penempatan", query: { bahasa: program.slug } }}>
                <ProgramIcon
                  slug={program.slug}
                  category={program.category}
                  flagEmoji={program.flagEmoji}
                  size="xs"
                />
                <span>{getLocalizedText(program.name, locale)}</span>
              </Link>
            </Button>
          ))}
        </div>
      </div>

      <div className="mt-8">
        {quiz && <PlacementQuizClient key={quiz.languageSlug} quiz={quiz} />}
      </div>
    </div>
  );
}
