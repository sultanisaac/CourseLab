import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProgramIcon } from "@/components/ui/CountryFlag";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatDayOfWeek, formatIDR } from "@/lib/format";
import { getLocalizedText } from "@/lib/schemas/common";
import { buildBreadcrumbJsonLd, buildCourseJsonLd, buildPageMetadata } from "@/lib/seo";
import {
  getAllBranches,
  getAllPackages,
  getAllTutors,
  getClassesByProgram,
  getProgramBySlug,
} from "@/server/repositories";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; level: string }>;
}): Promise<Metadata> {
  const { locale, level } = (await params) as { locale: Locale; level: string };
  const program = await getProgramBySlug(level);
  if (!program || program.category !== "bimbel") {
    return {};
  }
  const programName = getLocalizedText(program.name, locale);
  return buildPageMetadata({
    locale,
    title: programName,
    description: getLocalizedText(program.description, locale),
    pathId: `/program/bimbel/${program.slug}`,
    pathEn: `/programs/tutoring/${program.slug}`,
  });
}

export default async function BimbelDetailPage({
  params,
}: {
  params: Promise<{ locale: string; level: string }>;
}) {
  const { locale, level } = (await params) as { locale: Locale; level: string };
  setRequestLocale(locale);

  const program = await getProgramBySlug(level);
  if (!program || program.category !== "bimbel") {
    notFound();
  }

  const [classes, allTutors, allPackages, allBranches] = await Promise.all([
    getClassesByProgram(program.id),
    getAllTutors({ activeOnly: true }),
    getAllPackages({ activeOnly: true }),
    getAllBranches({ activeOnly: true }),
  ]);

  const bimbelTutors = allTutors.filter((tutor) => tutor.languages.includes(program.slug));
  const bimbelPackages = allPackages.filter((pkg) => pkg.id.startsWith("pkg-bimbel-"));
  const branchMap = new Map(allBranches.map((b) => [b.id, b]));

  const t = await getTranslations("Pages.bimbelDetail");
  const tCommon = await getTranslations("Common");
  const tHome = await getTranslations("Home");
  const tNav = await getTranslations("Nav");
  const programName = getLocalizedText(program.name, locale);

  const coursePath =
    locale === "id" ? `/program/bimbel/${program.slug}` : `/programs/tutoring/${program.slug}`;

  const methods = [
    { title: t("method1Title"), desc: t("method1Desc") },
    { title: t("method2Title"), desc: t("method2Desc") },
    { title: t("method3Title"), desc: t("method3Desc") },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <JsonLd data={buildCourseJsonLd(program, locale, coursePath)} />
      <JsonLd
        data={buildBreadcrumbJsonLd(
          [
            { name: tNav("home"), path: "/" },
            { name: tNav("programs"), path: locale === "id" ? "/program" : "/programs" },
            { name: programName, path: coursePath },
          ],
          locale,
        )}
      />

      <div className="from-brand-primary to-brand-primary-dark rounded-2xl bg-gradient-to-br p-8 text-white sm:p-10">
        <ProgramIcon
          slug={program.slug}
          category={program.category}
          flagEmoji={program.flagEmoji}
          size="lg"
          tone="dark"
        />
        <h1 className="font-heading mt-4 text-4xl font-bold text-white">{programName}</h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-white/90">
          {getLocalizedText(program.description, locale)}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="cta" asChild>
            <Link href="/trial">{t("bookTrialCta")}</Link>
          </Button>
          <Button
            variant="outline"
            asChild
            className="hover:text-brand-primary border-white/30 bg-white/10 text-white hover:bg-white"
          >
            <Link href={{ pathname: "/jadwal", query: { bahasa: program.slug } }}>
              {tHome("viewSchedule")}
            </Link>
          </Button>
        </div>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("subjectsHeading")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {program.subjects.map((subject) => (
              <Badge key={subject} variant="secondary">
                {subject}
              </Badge>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("levelsHeading")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {program.levels.map((lvl) => (
              <Badge key={lvl} variant="outline">
                {lvl}
              </Badge>
            ))}
          </CardContent>
        </Card>
      </div>

      <section className="mt-12">
        <h2 className="font-heading text-brand-primary text-2xl font-bold">
          {t("methodologyHeading")}
        </h2>
        <div className="mt-4 grid gap-5 md:grid-cols-3">
          {methods.map((method, idx) => (
            <Card key={method.title}>
              <CardHeader>
                <Badge variant="default" className="w-fit">
                  0{idx + 1}
                </Badge>
                <CardTitle className="mt-2 text-lg">{method.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-text-body text-sm leading-relaxed">{method.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {classes.length > 0 && (
        <section className="mt-12">
          <h2 className="font-heading text-brand-primary text-2xl font-bold">
            {t("scheduleHeading")}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {classes.map((cls) => {
              const branch = cls.branchId ? branchMap.get(cls.branchId) : null;
              return (
                <Card key={cls.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-lg">{cls.level}</CardTitle>
                      <Badge variant="success">
                        {tCommon("seatsAvailable", {
                          count: Math.max(cls.capacity - cls.seatsTaken, 0),
                        })}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="text-text-body text-sm">
                    <p className="text-text-strong font-medium">
                      {formatDayOfWeek(cls.dayOfWeek, locale)} • {cls.startTime}–{cls.endTime} WIB
                    </p>
                    <p className="text-muted-foreground mt-1">
                      {branch
                        ? getLocalizedText(branch.name, locale)
                        : tCommon("deliveryLabels.online")}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {bimbelPackages.length > 0 && (
        <section className="mt-12">
          <div className="grid gap-5 md:grid-cols-2">
            {bimbelPackages.map((pkg) => (
              <Card key={pkg.id} className="flex flex-col justify-between">
                <CardHeader>
                  <CardTitle className="text-lg">{getLocalizedText(pkg.name, locale)}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="font-heading text-brand-primary text-2xl font-bold">
                    {formatIDR(pkg.priceMonthly, locale)}{" "}
                    <span className="text-muted-foreground font-sans text-xs font-normal">
                      {tCommon("perMonth")}
                    </span>
                  </p>
                  <p className="text-text-body mt-1 text-sm">
                    {getLocalizedText(pkg.description, locale)}
                  </p>
                </CardContent>
                <CardFooter>
                  <Button variant="cta" size="sm" asChild>
                    <Link href="/trial">{t("bookTrialCta")}</Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </section>
      )}

      {bimbelTutors.length > 0 && (
        <section className="mt-12">
          <h2 className="font-heading text-brand-primary text-2xl font-bold">
            {t("tutorsHeading")}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {bimbelTutors.map((tutor) => (
              <Card key={tutor.id}>
                <CardHeader>
                  <CardTitle className="text-lg">{tutor.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-text-body text-sm">{getLocalizedText(tutor.bio, locale)}</p>
                </CardContent>
                <CardFooter>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={{ pathname: "/pengajar/[slug]", params: { slug: tutor.slug } }}>
                      {tCommon("learnMore")}
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
