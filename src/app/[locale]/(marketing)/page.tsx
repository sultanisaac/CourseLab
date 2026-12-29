import type { Metadata } from "next";
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  CreditCard,
  Globe2,
  LineChart,
  Star,
  Users,
} from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { FaqAccordion } from "@/components/marketing/FaqAccordion";
import { JsonLd } from "@/components/seo/JsonLd";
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
import { formatIDR } from "@/lib/format";
import { getLocalizedText } from "@/lib/schemas/common";
import { buildOrganizationJsonLd, buildPageMetadata } from "@/lib/seo";
import {
  getAllFaqs,
  getAllPackages,
  getAllTestimonials,
  getAllTutors,
  getProgramsByCategory,
} from "@/server/repositories";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return buildPageMetadata({
    locale,
    title: t("siteTitle"),
    description: t("siteDescription"),
    pathId: "/",
    pathEn: "/",
  });
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const t = await getTranslations("Home");
  const tCommon = await getTranslations("Common");

  const [languagePrograms, bimbelPrograms, tutors, testimonials, packages, faqs] =
    await Promise.all([
      getProgramsByCategory("language", { activeOnly: true }),
      getProgramsByCategory("bimbel", { activeOnly: true }),
      getAllTutors({ activeOnly: true }),
      getAllTestimonials({ featuredOnly: true }),
      getAllPackages({ activeOnly: true }),
      getAllFaqs({ activeOnly: true }),
    ]);

  const featuredTutors = tutors.slice(0, 4);
  const featuredPackages = packages.slice(0, 3);
  const homeFaqs = faqs.slice(0, 4);

  const journeySteps = [
    { icon: BookOpen, title: t("step1Title"), desc: t("step1Desc") },
    { icon: Calendar, title: t("step2Title"), desc: t("step2Desc") },
    { icon: CreditCard, title: t("step3Title"), desc: t("step3Desc") },
    { icon: LineChart, title: t("step4Title"), desc: t("step4Desc") },
  ];

  const whyItems = [
    { icon: Award, title: t("why1Title"), desc: t("why1Desc") },
    { icon: CheckCircle2, title: t("why2Title"), desc: t("why2Desc") },
    { icon: LineChart, title: t("why3Title"), desc: t("why3Desc") },
    { icon: Globe2, title: t("why4Title"), desc: t("why4Desc") },
  ];

  const stats = [
    { value: t("stats.languagesValue"), label: t("stats.languagesLabel") },
    { value: t("stats.bimbelValue"), label: t("stats.bimbelLabel") },
    { value: t("stats.branchesValue"), label: t("stats.branchesLabel") },
    { value: t("stats.satisfactionValue"), label: t("stats.satisfactionLabel") },
  ];

  return (
    <div>
      <JsonLd data={buildOrganizationJsonLd(locale)} />

      {/* Hero */}
      <section className="border-border from-brand-primary via-brand-primary to-brand-primary-dark border-b bg-gradient-to-br text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-3xl">
            <Badge className="border border-white/25 bg-white/10 text-white">{t("badge")}</Badge>
            <h1 className="font-heading mt-5 text-4xl font-bold tracking-tight text-white sm:text-5xl">
              {t("heroTitle")}
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-white/90">{t("heroSubtitle")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button variant="cta" size="lg" asChild>
                <Link href="/trial">
                  {t("primaryCta")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                variant="outline"
                size="lg"
                asChild
                className="hover:text-brand-primary border-white/30 bg-white/10 text-white hover:bg-white"
              >
                <Link href="/program">{t("secondaryCta")}</Link>
              </Button>
            </div>
          </div>

          {/* Stats strip */}
          <div className="mt-12 grid gap-4 border-t border-white/15 pt-8 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.value} className="rounded-xl bg-white/10 px-4 py-3.5">
                <p className="font-heading text-2xl font-bold text-white">{stat.value}</p>
                <p className="mt-0.5 text-xs text-white/85">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Customer Journey */}
      <section className="bg-surface-tint py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-heading text-brand-primary text-3xl font-bold">
              {t("journeyTitle")}
            </h2>
            <p className="text-text-body mt-2 text-base">{t("journeySubtitle")}</p>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {journeySteps.map(({ icon: Icon, title, desc }) => (
              <Card key={title} className="bg-white">
                <CardHeader>
                  <div className="bg-surface-tint text-brand-primary flex h-11 w-11 items-center justify-center rounded-lg">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <CardTitle className="mt-3 text-lg">{title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-text-body text-sm leading-relaxed">{desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* 7 Foreign Languages */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-heading text-brand-primary text-3xl font-bold">
                {t("languagesTitle")}
              </h2>
              <p className="text-text-body mt-2 text-base">{t("languagesSubtitle")}</p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/program">{tCommon("viewAll")}</Link>
            </Button>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {languagePrograms.map((program) => (
              <Card key={program.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <ProgramIcon
                      slug={program.slug}
                      category={program.category}
                      flagEmoji={program.flagEmoji}
                      size="md"
                    />
                    <Badge variant="secondary">{program.levels[0]}</Badge>
                  </div>
                  <CardTitle className="mt-3">{getLocalizedText(program.name, locale)}</CardTitle>
                  <CardDescription>
                    {getLocalizedText(program.shortDescription, locale)}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-1.5">
                    {program.examPrep.slice(0, 3).map((exam) => (
                      <Badge key={exam} variant="outline">
                        {exam}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
                <CardFooter>
                  <Button variant="secondary" size="sm" asChild className="w-full">
                    <Link
                      href={{
                        pathname: "/program/bahasa/[language]",
                        params: { language: program.slug },
                      }}
                    >
                      {t("exploreLanguage")}
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Bimbel Section */}
      <section className="border-border bg-surface-muted/45 border-t py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-heading text-brand-primary text-3xl font-bold">
                {t("bimbelTitle")}
              </h2>
              <p className="text-text-body mt-2 text-base">{t("bimbelSubtitle")}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" asChild>
                <Link href="/jadwal">{t("viewSchedule")}</Link>
              </Button>
              <Button asChild>
                <Link href="/harga">{t("viewPricing")}</Link>
              </Button>
            </div>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {bimbelPrograms.map((program) => (
              <Card key={program.id} className="flex flex-col justify-between bg-white">
                <CardHeader>
                  <ProgramIcon
                    slug={program.slug}
                    category={program.category}
                    flagEmoji={program.flagEmoji}
                    size="md"
                  />
                  <CardTitle className="mt-2">{getLocalizedText(program.name, locale)}</CardTitle>
                  <CardDescription>
                    {getLocalizedText(program.shortDescription, locale)}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-1.5">
                    {program.subjects.slice(0, 4).map((subject) => (
                      <Badge key={subject} variant="outline">
                        {subject}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
                <CardFooter>
                  <Button variant="secondary" size="sm" asChild className="w-full">
                    <Link
                      href={{
                        pathname: "/program/bimbel/[level]",
                        params: { level: program.slug },
                      }}
                    >
                      {t("exploreLanguage")}
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Why CourseLab */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-heading text-brand-primary text-3xl font-bold">{t("whyTitle")}</h2>
            <p className="text-text-body mt-2 text-base">{t("whySubtitle")}</p>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {whyItems.map(({ icon: Icon, title, desc }) => (
              <Card key={title}>
                <CardHeader>
                  <div className="bg-brand-primary flex h-11 w-11 items-center justify-center rounded-lg text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <CardTitle className="mt-3 text-lg">{title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-text-body text-sm leading-relaxed">{desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Tutors */}
      <section className="border-border bg-surface-tint border-t py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-heading text-brand-primary text-3xl font-bold">
                {t("tutorsTitle")}
              </h2>
              <p className="text-text-body mt-2 text-base">{t("tutorsSubtitle")}</p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/pengajar">
                <Users className="h-4 w-4" aria-hidden="true" />
                {t("viewAllTutors")}
              </Link>
            </Button>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featuredTutors.map((tutor) => (
              <Card key={tutor.id} className="flex flex-col justify-between bg-white">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <Image
                      src={tutor.photoUrl}
                      alt={tutor.name}
                      width={56}
                      height={56}
                      className="border-border h-14 w-14 shrink-0 rounded-full border object-cover"
                    />
                    <div className="min-w-0">
                      <CardTitle className="text-base">{tutor.name}</CardTitle>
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
                    {tutor.certifications.slice(0, 2).map((cert) => (
                      <Badge key={cert} variant="secondary">
                        {cert}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
                <CardFooter>
                  <Button variant="outline" size="sm" asChild className="w-full">
                    <Link href={{ pathname: "/pengajar/[slug]", params: { slug: tutor.slug } }}>
                      <span>{tCommon("viewProfile")}</span>
                      <span className="sr-only"> {tutor.name}</span>
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials & Exam Results */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-heading text-brand-primary text-3xl font-bold">
                {t("testimonialsTitle")}
              </h2>
              <p className="text-text-body mt-2 text-base">{t("testimonialsSubtitle")}</p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/testimoni">{t("viewAllTestimonials")}</Link>
            </Button>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {testimonials.map((item) => (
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
                      <Badge variant="success">
                        {getLocalizedText(item.achievementBadge, locale)}
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <blockquote className="text-text-body text-sm leading-relaxed">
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
        </div>
      </section>

      {/* Pricing Teaser */}
      <section className="border-border bg-surface-muted/45 border-t py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-heading text-brand-primary text-3xl font-bold">
                {t("pricingTeaserTitle")}
              </h2>
              <p className="text-text-body mt-2 text-base">{t("pricingTeaserSubtitle")}</p>
            </div>
            <Button asChild>
              <Link href="/harga">{t("viewPricing")}</Link>
            </Button>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {featuredPackages.map((pkg) => (
              <Card
                key={pkg.id}
                className={
                  pkg.featured
                    ? "border-brand-primary flex flex-col justify-between border-2 bg-white shadow-md"
                    : "flex flex-col justify-between bg-white"
                }
              >
                <CardHeader>
                  <CardTitle className="text-lg">{getLocalizedText(pkg.name, locale)}</CardTitle>
                  <CardDescription>{getLocalizedText(pkg.description, locale)}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="font-heading text-brand-primary text-3xl font-bold">
                    {formatIDR(pkg.priceMonthly, locale)}{" "}
                    <span className="text-muted-foreground font-sans text-sm font-normal">
                      {tCommon("perMonth")}
                    </span>
                  </p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {tCommon("sessionsPerMonth", { count: pkg.sessionsPerMonth })} •{" "}
                    {pkg.durationMin} min
                  </p>
                </CardContent>
                <CardFooter>
                  <Button variant={pkg.featured ? "cta" : "outline"} asChild className="w-full">
                    <Link href="/trial">{tCommon("bookFreeTrial")}</Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Teaser */}
      <section className="py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-heading text-brand-primary text-3xl font-bold">
                {t("faqTitle")}
              </h2>
              <p className="text-text-body mt-2 text-base">{t("faqSubtitle")}</p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/faq">{t("viewAllFaq")}</Link>
            </Button>
          </div>
          <div className="mt-8">
            <FaqAccordion items={homeFaqs} locale={locale} />
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="border-brand-primary bg-brand-primary border-t py-14 text-white">
        <div className="mx-auto flex max-w-5xl flex-col items-center px-4 text-center sm:px-6 lg:px-8">
          <h2 className="font-heading text-3xl font-bold text-white sm:text-4xl">
            {t("finalCtaTitle")}
          </h2>
          <p className="mt-3 max-w-2xl text-base text-white/90">{t("finalCtaSubtitle")}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button variant="cta" size="lg" asChild>
              <Link href="/trial">
                {t("primaryCta")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              asChild
              className="hover:text-brand-primary border-white/30 bg-white/10 text-white hover:bg-white"
            >
              <Link href="/jadwal">{t("viewSchedule")}</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
