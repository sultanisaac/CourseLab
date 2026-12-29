import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProgramIcon } from "@/components/ui/CountryFlag";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { getLocalizedText } from "@/lib/schemas/common";
import { buildPageMetadata } from "@/lib/seo";
import { getAllPrograms, getAllTutors } from "@/server/repositories";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "Pages.tutors" });
  return buildPageMetadata({
    locale,
    title: t("title"),
    description: t("description"),
    pathId: "/pengajar",
    pathEn: "/tutors",
  });
}

export default async function TutorsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ bahasa?: string; native?: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  const { bahasa, native } = await searchParams;
  setRequestLocale(locale);

  const t = await getTranslations("Pages.tutors");
  const tCommon = await getTranslations("Common");

  const [tutors, programs] = await Promise.all([
    getAllTutors({ activeOnly: true }),
    getAllPrograms({ activeOnly: true }),
  ]);

  const filtered = tutors.filter((tutor) => {
    if (bahasa && !tutor.languages.includes(bahasa)) return false;
    if (native === "1" && !tutor.isNativeSpeaker) return false;
    return true;
  });

  function buildQuery(updates: { bahasa?: string; native?: string }) {
    const merged = { bahasa, native, ...updates };
    const query: Record<string, string> = {};
    if (merged.bahasa) query.bahasa = merged.bahasa;
    if (merged.native) query.native = merged.native;
    return query;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-heading text-brand-primary text-4xl font-bold">{t("title")}</h1>
        <p className="text-text-body mt-2 text-base">{t("description")}</p>
      </div>

      {/* Filters */}
      <div className="border-border bg-surface-tint/60 mt-8 space-y-3 rounded-xl border p-5">
        <div className="flex flex-wrap gap-2">
          <Button variant={!bahasa ? "default" : "outline"} size="sm" asChild>
            <Link href={{ pathname: "/pengajar", query: buildQuery({ bahasa: undefined }) }}>
              {t("allPrograms")}
            </Link>
          </Button>
          {programs
            .filter((p) => p.category === "language")
            .map((p) => (
              <Button
                key={p.id}
                variant={bahasa === p.slug ? "default" : "outline"}
                size="sm"
                asChild
              >
                <Link href={{ pathname: "/pengajar", query: buildQuery({ bahasa: p.slug }) }}>
                  <ProgramIcon
                    slug={p.slug}
                    category={p.category}
                    flagEmoji={p.flagEmoji}
                    size="xs"
                  />
                  <span>{getLocalizedText(p.name, locale)}</span>
                </Link>
              </Button>
            ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant={native !== "1" ? "default" : "outline"} size="sm" asChild>
            <Link href={{ pathname: "/pengajar", query: buildQuery({ native: undefined }) }}>
              {t("allTutors")}
            </Link>
          </Button>
          <Button variant={native === "1" ? "default" : "outline"} size="sm" asChild>
            <Link href={{ pathname: "/pengajar", query: buildQuery({ native: "1" }) }}>
              {t("nativeOnly")}
            </Link>
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="mt-8 p-8 text-center">
          <h2 className="font-heading text-text-strong text-xl font-bold">
            {tCommon("noResultsTitle")}
          </h2>
          <p className="text-muted-foreground mt-2 text-sm">{tCommon("noResultsDesc")}</p>
          <div className="mt-5">
            <Button asChild>
              <Link href="/pengajar">{tCommon("resetFilters")}</Link>
            </Button>
          </div>
        </Card>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tutor) => (
            <Card key={tutor.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center gap-3.5">
                  <Image
                    src={tutor.photoUrl}
                    alt={tutor.name}
                    width={64}
                    height={64}
                    className="border-border h-16 w-16 shrink-0 rounded-full border object-cover"
                  />
                  <div className="min-w-0">
                    <CardTitle className="text-lg">{tutor.name}</CardTitle>
                    <p className="text-muted-foreground text-xs">
                      {tCommon("yearsExp", { years: tutor.experienceYears })}
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-text-body text-sm leading-relaxed">
                  {getLocalizedText(tutor.bio, locale)}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {tutor.isNativeSpeaker && (
                    <Badge variant="default">{tCommon("nativeSpeaker")}</Badge>
                  )}
                  {tutor.certifications.map((cert) => (
                    <Badge key={cert} variant="secondary">
                      {cert}
                    </Badge>
                  ))}
                </div>
              </CardContent>
              <CardFooter>
                <Button variant="outline" size="sm" asChild className="w-full">
                  <Link href={{ pathname: "/pengajar/[slug]", params: { slug: tutor.slug } }}>
                    {t("viewProfile")}
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
