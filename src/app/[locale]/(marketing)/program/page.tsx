import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProgramIcon } from "@/components/ui/CountryFlag";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import type { AgeGroup, ClassFormat, DeliveryMode, ProgramCategory } from "@/lib/schemas/catalog";
import { getLocalizedText } from "@/lib/schemas/common";
import { buildPageMetadata } from "@/lib/seo";
import { getAllPrograms } from "@/server/repositories";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "Pages.programs" });
  return buildPageMetadata({
    locale,
    title: t("title"),
    description: t("description"),
    pathId: "/program",
    pathEn: "/programs",
  });
}

interface ProgramFilters {
  category?: string;
  age?: string;
  format?: string;
  delivery?: string;
}

function buildFilterQuery(current: ProgramFilters, updates: Partial<ProgramFilters>) {
  const merged = { ...current, ...updates };
  const query: Record<string, string> = {};
  if (merged.category) query.category = merged.category;
  if (merged.age) query.age = merged.age;
  if (merged.format) query.format = merged.format;
  if (merged.delivery) query.delivery = merged.delivery;
  return query;
}

export default async function ProgramsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<ProgramFilters>;
}) {
  const { locale } = (await params) as { locale: Locale };
  const filters = await searchParams;
  setRequestLocale(locale);

  const t = await getTranslations("Pages.programs");
  const tCommon = await getTranslations("Common");
  const tHome = await getTranslations("Home");

  const allPrograms = await getAllPrograms({ activeOnly: true });

  const filtered = allPrograms.filter((program) => {
    if (
      filters.category &&
      (filters.category === "language" || filters.category === "bimbel") &&
      program.category !== (filters.category as ProgramCategory)
    ) {
      return false;
    }
    if (filters.age && !program.ageGroups.includes(filters.age as AgeGroup)) {
      return false;
    }
    if (filters.format && !program.formats.includes(filters.format as ClassFormat)) {
      return false;
    }
    if (filters.delivery && !program.deliveryModes.includes(filters.delivery as DeliveryMode)) {
      return false;
    }
    return true;
  });

  const hasActiveFilter = Boolean(
    filters.category || filters.age || filters.format || filters.delivery,
  );

  const ageOptions: AgeGroup[] = ["kids", "teens", "adults"];
  const formatOptions: ClassFormat[] = ["private", "semi_private", "group"];
  const deliveryOptions: DeliveryMode[] = ["online", "offline", "hybrid"];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-heading text-brand-primary text-4xl font-bold">{t("title")}</h1>
        <p className="text-text-body mt-3 text-base">{t("description")}</p>
      </div>

      {/* Filter Bar */}
      <div
        data-testid="program-filters"
        className="border-border bg-surface-tint/60 mt-8 space-y-4 rounded-xl border p-5"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-brand-primary mr-1 text-xs font-bold tracking-wide uppercase">
            {t("filterCategory")}:
          </span>
          <Button variant={!filters.category ? "default" : "outline"} size="sm" asChild>
            <Link
              href={{
                pathname: "/program",
                query: buildFilterQuery(filters, { category: undefined }),
              }}
            >
              {t("filterAll")}
            </Link>
          </Button>
          <Button
            variant={filters.category === "language" ? "default" : "outline"}
            size="sm"
            asChild
          >
            <Link
              href={{
                pathname: "/program",
                query: buildFilterQuery(filters, { category: "language" }),
              }}
            >
              {t("filterLanguage")}
            </Link>
          </Button>
          <Button variant={filters.category === "bimbel" ? "default" : "outline"} size="sm" asChild>
            <Link
              href={{
                pathname: "/program",
                query: buildFilterQuery(filters, { category: "bimbel" }),
              }}
            >
              {t("filterBimbel")}
            </Link>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-brand-primary mr-1 text-xs font-bold tracking-wide uppercase">
            {t("filterAge")}:
          </span>
          <Button variant={!filters.age ? "default" : "outline"} size="sm" asChild>
            <Link
              href={{ pathname: "/program", query: buildFilterQuery(filters, { age: undefined }) }}
            >
              {t("filterAll")}
            </Link>
          </Button>
          {ageOptions.map((age) => (
            <Button
              key={age}
              variant={filters.age === age ? "default" : "outline"}
              size="sm"
              asChild
            >
              <Link href={{ pathname: "/program", query: buildFilterQuery(filters, { age }) }}>
                {tCommon(`ageGroupLabels.${age}`)}
              </Link>
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-brand-primary mr-1 text-xs font-bold tracking-wide uppercase">
            {t("filterFormat")}:
          </span>
          <Button variant={!filters.format ? "default" : "outline"} size="sm" asChild>
            <Link
              href={{
                pathname: "/program",
                query: buildFilterQuery(filters, { format: undefined }),
              }}
            >
              {t("filterAll")}
            </Link>
          </Button>
          {formatOptions.map((format) => (
            <Button
              key={format}
              variant={filters.format === format ? "default" : "outline"}
              size="sm"
              asChild
            >
              <Link href={{ pathname: "/program", query: buildFilterQuery(filters, { format }) }}>
                {tCommon(`formatLabels.${format}`)}
              </Link>
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-brand-primary mr-1 text-xs font-bold tracking-wide uppercase">
              {t("filterDelivery")}:
            </span>
            <Button variant={!filters.delivery ? "default" : "outline"} size="sm" asChild>
              <Link
                href={{
                  pathname: "/program",
                  query: buildFilterQuery(filters, { delivery: undefined }),
                }}
              >
                {t("filterAll")}
              </Link>
            </Button>
            {deliveryOptions.map((delivery) => (
              <Button
                key={delivery}
                variant={filters.delivery === delivery ? "default" : "outline"}
                size="sm"
                asChild
              >
                <Link
                  href={{ pathname: "/program", query: buildFilterQuery(filters, { delivery }) }}
                >
                  {tCommon(`deliveryLabels.${delivery}`)}
                </Link>
              </Button>
            ))}
          </div>

          {hasActiveFilter && (
            <Button variant="ghost" size="sm" asChild>
              <Link href="/program">{tCommon("resetFilters")}</Link>
            </Button>
          )}
        </div>
      </div>

      <p className="text-muted-foreground mt-6 text-sm font-medium" data-testid="program-count">
        {t("resultCount", { count: filtered.length })}
      </p>

      {filtered.length === 0 ? (
        <Card className="mt-6 p-8 text-center">
          <h2 className="font-heading text-text-strong text-xl font-bold">
            {tCommon("noResultsTitle")}
          </h2>
          <p className="text-muted-foreground mt-2 text-sm">{tCommon("noResultsDesc")}</p>
          <div className="mt-5">
            <Button asChild>
              <Link href="/program">{tCommon("resetFilters")}</Link>
            </Button>
          </div>
        </Card>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((program) => (
            <Card key={program.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <ProgramIcon
                    slug={program.slug}
                    category={program.category}
                    flagEmoji={program.flagEmoji}
                    size="md"
                  />
                  <Badge variant={program.category === "language" ? "secondary" : "default"}>
                    {program.category === "language" ? t("filterLanguage") : t("filterBimbel")}
                  </Badge>
                </div>
                <CardTitle className="mt-2">{getLocalizedText(program.name, locale)}</CardTitle>
                <CardDescription>
                  {getLocalizedText(program.shortDescription, locale)}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {(program.category === "language" ? program.levels : program.subjects)
                    .slice(0, 4)
                    .map((item) => (
                      <Badge key={item} variant="outline">
                        {item}
                      </Badge>
                    ))}
                </div>
              </CardContent>
              <CardFooter>
                <Button asChild size="sm" className="w-full">
                  {program.category === "language" ? (
                    <Link
                      href={{
                        pathname: "/program/bahasa/[language]",
                        params: { language: program.slug },
                      }}
                    >
                      {tHome("exploreLanguage")}
                    </Link>
                  ) : (
                    <Link
                      href={{
                        pathname: "/program/bimbel/[level]",
                        params: { level: program.slug },
                      }}
                    >
                      {tHome("exploreLanguage")}
                    </Link>
                  )}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
