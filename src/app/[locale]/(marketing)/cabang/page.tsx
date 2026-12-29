import type { Metadata } from "next";
import { Clock, ExternalLink, Globe2, MapPin, Phone } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getLocalizedText } from "@/lib/schemas/common";
import { buildLocalBusinessJsonLd, buildPageMetadata } from "@/lib/seo";
import { getAllBranches } from "@/server/repositories";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "Pages.branches" });
  return buildPageMetadata({
    locale,
    title: t("title"),
    description: t("description"),
    pathId: "/cabang",
    pathEn: "/branches",
  });
}

export default async function BranchesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const t = await getTranslations("Pages.branches");
  const tCommon = await getTranslations("Common");
  const branches = await getAllBranches({ activeOnly: true });

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {branches.map((branch) => (
        <JsonLd key={branch.id} data={buildLocalBusinessJsonLd(branch, locale)} />
      ))}

      <div className="max-w-3xl">
        <h1 className="font-heading text-brand-primary text-4xl font-bold">{t("title")}</h1>
        <p className="text-text-body mt-2 text-base">{t("description")}</p>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {branches.map((branch) => (
          <Card key={branch.id} className="flex flex-col justify-between">
            <CardHeader>
              <Badge variant="secondary" className="w-fit">
                {branch.city}
              </Badge>
              <CardTitle className="mt-2">{getLocalizedText(branch.name, locale)}</CardTitle>
            </CardHeader>
            <CardContent className="text-text-body space-y-4 text-sm">
              <div className="space-y-2">
                <p className="flex items-start gap-2">
                  <MapPin
                    className="text-brand-primary mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{branch.address}</span>
                </p>
                <p className="flex items-start gap-2">
                  <Clock
                    className="text-brand-primary mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{getLocalizedText(branch.hours, locale)}</span>
                </p>
                <p className="flex items-start gap-2">
                  <Phone
                    className="text-brand-primary mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{branch.phone}</span>
                </p>
              </div>

              <div>
                <p className="text-brand-primary text-xs font-bold tracking-wide uppercase">
                  {t("facilitiesHeading")}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {branch.facilities.map((facility) => (
                    <Badge key={facility} variant="outline">
                      {facility}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-2">
              <Button variant="cta" size="sm" asChild className="w-full">
                <Link href={{ pathname: "/trial", query: { branch: branch.id } }}>
                  {t("bookAtBranch")}
                </Link>
              </Button>
              <Button variant="outline" size="sm" asChild className="w-full">
                <a href={branch.mapsUrl} target="_blank" rel="noopener noreferrer">
                  {t("openMaps")}
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      {/* Online Option Note */}
      <Card className="border-brand-primary/20 bg-surface-tint mt-10 p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Globe2 className="text-brand-primary mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-heading text-brand-primary text-xl font-bold">
                {t("onlineNoteTitle")}
              </h2>
              <p className="text-text-body mt-1 text-sm">{t("onlineNoteDesc")}</p>
            </div>
          </div>
          <Button asChild>
            <Link href={{ pathname: "/jadwal", query: { mode: "online" } }}>
              {tCommon("viewAll")}
            </Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
