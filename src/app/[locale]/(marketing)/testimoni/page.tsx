import type { Metadata } from "next";
import { Star } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getLocalizedText } from "@/lib/schemas/common";
import { buildPageMetadata, buildReviewsJsonLd } from "@/lib/seo";
import { getAllTestimonials } from "@/server/repositories";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "Pages.testimonials" });
  return buildPageMetadata({
    locale,
    title: t("title"),
    description: t("description"),
    pathId: "/testimoni",
    pathEn: "/testimonials",
  });
}

export default async function TestimonialsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  const { category } = await searchParams;
  setRequestLocale(locale);

  const t = await getTranslations("Pages.testimonials");
  const tCommon = await getTranslations("Common");

  const validCategory = category === "language" || category === "bimbel" ? category : undefined;

  const allTestimonials = await getAllTestimonials();
  const filtered = validCategory
    ? allTestimonials.filter((item) => item.programCategory === validCategory)
    : allTestimonials;

  const avgRating =
    allTestimonials.length > 0
      ? (
          allTestimonials.reduce((sum, item) => sum + item.rating, 0) / allTestimonials.length
        ).toFixed(1)
      : "5.0";

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <JsonLd data={buildReviewsJsonLd(allTestimonials, locale)} />

      <div className="max-w-3xl">
        <Badge variant="secondary">
          {t("ratingSummary", { rating: avgRating, count: allTestimonials.length })}
        </Badge>
        <h1 className="font-heading text-brand-primary mt-3 text-4xl font-bold">{t("title")}</h1>
        <p className="text-text-body mt-2 text-base">{t("description")}</p>
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        <Button variant={!validCategory ? "default" : "outline"} size="sm" asChild>
          <Link href="/testimoni">{t("filterAll")}</Link>
        </Button>
        <Button variant={validCategory === "language" ? "default" : "outline"} size="sm" asChild>
          <Link href={{ pathname: "/testimoni", query: { category: "language" } }}>
            {t("filterLanguage")}
          </Link>
        </Button>
        <Button variant={validCategory === "bimbel" ? "default" : "outline"} size="sm" asChild>
          <Link href={{ pathname: "/testimoni", query: { category: "bimbel" } }}>
            {t("filterBimbel")}
          </Link>
        </Button>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {filtered.map((item) => (
          <Card key={item.id} className="flex flex-col justify-between">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  role="img"
                  className="text-status-warning flex items-center gap-0.5"
                  aria-label={`${item.rating} / 5`}
                >
                  {Array.from({ length: item.rating }).map((_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-current" aria-hidden="true" />
                  ))}
                </div>
                {item.achievementBadge && (
                  <Badge variant="success">{getLocalizedText(item.achievementBadge, locale)}</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <blockquote className="text-text-body text-base leading-relaxed">
                &ldquo;{getLocalizedText(item.quote, locale)}&rdquo;
              </blockquote>
            </CardContent>
            <CardFooter className="flex flex-col items-start">
              <p className="text-text-strong text-sm font-semibold">{item.authorName}</p>
              <p className="text-muted-foreground text-xs">
                {getLocalizedText(item.authorRole, locale)}
              </p>
            </CardFooter>
          </Card>
        ))}
      </div>

      <div className="mt-12 text-center">
        <Button variant="cta" size="lg" asChild>
          <Link href="/trial">{tCommon("bookFreeTrial")}</Link>
        </Button>
      </div>
    </div>
  );
}
