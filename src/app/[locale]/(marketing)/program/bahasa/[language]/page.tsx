import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { FaqAccordion } from "@/components/marketing/FaqAccordion";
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
  getAllFaqs,
  getAllPackages,
  getAllTutors,
  getClassesByProgram,
  getProgramBySlug,
} from "@/server/repositories";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; language: string }>;
}): Promise<Metadata> {
  const { locale, language } = (await params) as { locale: Locale; language: string };
  const program = await getProgramBySlug(language);
  if (!program || program.category !== "language") {
    return {};
  }
  const programName = getLocalizedText(program.name, locale);
  const t = await getTranslations({ locale, namespace: "Pages.languageDetail" });
  return buildPageMetadata({
    locale,
    title: t("title", { language: programName }),
    description: getLocalizedText(program.description, locale),
    pathId: `/program/bahasa/${program.slug}`,
    pathEn: `/programs/languages/${program.slug}`,
  });
}

export default async function LanguageDetailPage({
  params,
}: {
  params: Promise<{ locale: string; language: string }>;
}) {
  const { locale, language } = (await params) as { locale: Locale; language: string };
  setRequestLocale(locale);

  const program = await getProgramBySlug(language);
  if (!program || program.category !== "language") {
    notFound();
  }

  const [classes, allTutors, allPackages, allBranches, classFaqs] = await Promise.all([
    getClassesByProgram(program.id),
    getAllTutors({ activeOnly: true }),
    getAllPackages({ activeOnly: true }),
    getAllBranches({ activeOnly: true }),
    getAllFaqs({ activeOnly: true, category: "classes" }),
  ]);

  const languageTutors = allTutors.filter((tutor) => tutor.languages.includes(program.slug));
  const languagePackages = allPackages.filter((pkg) => pkg.id.startsWith("pkg-lang-"));
  const branchMap = new Map(allBranches.map((b) => [b.id, b]));

  const t = await getTranslations("Pages.languageDetail");
  const tCommon = await getTranslations("Common");
  const tHome = await getTranslations("Home");
  const tNav = await getTranslations("Nav");
  const programName = getLocalizedText(program.name, locale);

  const coursePath =
    locale === "id" ? `/program/bahasa/${program.slug}` : `/programs/languages/${program.slug}`;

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

      {/* Hero Header */}
      <div className="from-brand-primary to-brand-primary-dark rounded-2xl bg-gradient-to-br p-8 text-white sm:p-10">
        <div className="flex items-center gap-3">
          <ProgramIcon
            slug={program.slug}
            category={program.category}
            flagEmoji={program.flagEmoji}
            size="lg"
            tone="dark"
          />
          <Badge className="border border-white/25 bg-white/10 text-white">
            {program.levels[0]} → {program.levels[program.levels.length - 1]}
          </Badge>
        </div>

        <h1 className="font-heading mt-4 text-4xl font-bold text-white">
          {t("title", { language: programName })}
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-white/90">
          {getLocalizedText(program.description, locale)}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="cta" asChild>
            <Link href="/trial">{t("bookTrialCta", { language: programName })}</Link>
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
          <Button
            variant="outline"
            asChild
            className="hover:text-brand-primary border-white/30 bg-white/10 text-white hover:bg-white"
          >
            <Link href="/harga">{tHome("viewPricing")}</Link>
          </Button>
        </div>
      </div>

      {/* Why Learn + Roadmap */}
      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t("whyTitle", { language: programName })}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="text-text-body space-y-3 text-sm">
              {[t("whyPoint1"), t("whyPoint2"), t("whyPoint3")].map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="text-status-success mt-0.5 h-5 w-5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("formatsHeading")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {program.formats.map((format) => (
                <Badge key={format} variant="secondary">
                  {tCommon(`formatLabels.${format}`)}
                </Badge>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {program.deliveryModes.map((mode) => (
                <Badge key={mode} variant="outline">
                  {tCommon(`deliveryLabels.${mode}`)}
                </Badge>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {program.ageGroups.map((age) => (
                <Badge key={age} variant="outline">
                  {tCommon(`ageGroupLabels.${age}`)}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Levels & Exam Prep */}
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("levelsHeading")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {program.levels.map((level) => (
              <Badge key={level} variant="secondary">
                {level}
              </Badge>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("examsHeading")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {program.examPrep.map((exam) => (
              <Badge key={exam} variant="default">
                {exam}
              </Badge>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Schedule Preview */}
      <section className="mt-12">
        <h2 className="font-heading text-brand-primary text-2xl font-bold">
          {t("scheduleHeading")}
        </h2>
        {classes.length === 0 ? (
          <Card className="mt-4 p-6">
            <p className="text-text-body text-sm">{t("noGroupClasses")}</p>
          </Card>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {classes.map((cls) => {
              const branch = cls.branchId ? branchMap.get(cls.branchId) : null;
              const remaining = Math.max(cls.capacity - cls.seatsTaken, 0);
              return (
                <Card key={cls.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-lg">{cls.level}</CardTitle>
                      <Badge variant="success">
                        {tCommon("seatsAvailable", { count: remaining })}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="text-text-body space-y-1 text-sm">
                    <p className="text-text-strong font-medium">
                      {formatDayOfWeek(cls.dayOfWeek, locale)} • {cls.startTime}–{cls.endTime} WIB
                    </p>
                    <p className="text-muted-foreground">
                      {branch
                        ? getLocalizedText(branch.name, locale)
                        : tCommon("deliveryLabels.online")}
                    </p>
                  </CardContent>
                  <CardFooter>
                    <Button variant="cta" size="sm" asChild className="w-full">
                      <Link href="/trial">{tCommon("bookFreeTrial")}</Link>
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Tutors for this language */}
      {languageTutors.length > 0 && (
        <section className="mt-12">
          <h2 className="font-heading text-brand-primary text-2xl font-bold">
            {t("tutorsHeading", { language: programName })}
          </h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {languageTutors.map((tutor) => (
              <Card key={tutor.id}>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <Image
                      src={tutor.photoUrl}
                      alt={tutor.name}
                      width={56}
                      height={56}
                      className="border-border h-14 w-14 rounded-full border object-cover"
                    />
                    <div>
                      <CardTitle className="text-lg">{tutor.name}</CardTitle>
                      <p className="text-muted-foreground text-xs">
                        {tCommon("yearsExp", { years: tutor.experienceYears })}
                      </p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-text-body text-sm">{getLocalizedText(tutor.bio, locale)}</p>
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

      {/* Packages Preview */}
      <section className="mt-12">
        <h2 className="font-heading text-brand-primary text-2xl font-bold">
          {t("packagesHeading")}
        </h2>
        <div className="mt-4 grid gap-5 md:grid-cols-3">
          {languagePackages.map((pkg) => (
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
                <p className="text-muted-foreground mt-1 text-xs">
                  {tCommon("sessionsPerMonth", { count: pkg.sessionsPerMonth })} • {pkg.durationMin}{" "}
                  min
                </p>
              </CardContent>
              <CardFooter>
                <Button variant="secondary" size="sm" asChild className="w-full">
                  <Link href="/harga">{tHome("viewPricing")}</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </section>

      {/* Class FAQs */}
      {classFaqs.length > 0 && (
        <section className="mt-12">
          <h2 className="font-heading text-brand-primary text-2xl font-bold">{t("faqHeading")}</h2>
          <div className="mt-4">
            <FaqAccordion items={classFaqs} locale={locale} />
          </div>
        </section>
      )}
    </div>
  );
}
