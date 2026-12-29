import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProgramIcon } from "@/components/ui/CountryFlag";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatDayOfWeek } from "@/lib/format";
import { getLocalizedText } from "@/lib/schemas/common";
import { buildPageMetadata } from "@/lib/seo";
import { getAllClasses, getAllPrograms, getTutorBySlug } from "@/server/repositories";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = (await params) as { locale: Locale; slug: string };
  const tutor = await getTutorBySlug(slug);
  if (!tutor) return {};
  return buildPageMetadata({
    locale,
    title: tutor.name,
    description: getLocalizedText(tutor.bio, locale),
    pathId: `/pengajar/${tutor.slug}`,
    pathEn: `/tutors/${tutor.slug}`,
  });
}

export default async function TutorProfilePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = (await params) as { locale: Locale; slug: string };
  setRequestLocale(locale);

  const tutor = await getTutorBySlug(slug);
  if (!tutor) {
    notFound();
  }

  const [allClasses, allPrograms] = await Promise.all([
    getAllClasses(),
    getAllPrograms({ activeOnly: true }),
  ]);

  const tutorClasses = allClasses.filter((cls) => cls.tutorId === tutor.id);
  const taughtPrograms = allPrograms.filter((p) => tutor.languages.includes(p.slug));

  const t = await getTranslations("Pages.tutors");
  const tCommon = await getTranslations("Common");

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <Button variant="ghost" size="sm" asChild className="mb-6">
        <Link href="/pengajar">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("backToTutors")}
        </Link>
      </Button>

      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <Image
            src={tutor.photoUrl}
            alt={tutor.name}
            width={96}
            height={96}
            className="border-brand-primary/20 h-24 w-24 rounded-full border-2 object-cover"
          />
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {tutor.isNativeSpeaker && <Badge variant="default">{tCommon("nativeSpeaker")}</Badge>}
              <Badge variant="secondary">
                {tCommon("yearsExp", { years: tutor.experienceYears })}
              </Badge>
            </div>
            <h1 className="font-heading text-brand-primary mt-2 text-3xl font-bold">
              {tutor.name}
            </h1>
            <p className="text-text-body mt-2 text-base leading-relaxed">
              {getLocalizedText(tutor.bio, locale)}
            </p>
            <div className="mt-5">
              <Button variant="cta" asChild>
                <Link href={{ pathname: "/trial", query: { tutor: tutor.slug } }}>
                  {t("bookWithTutor", { name: tutor.name })}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("certificationsHeading")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {tutor.certifications.map((cert) => (
              <Badge key={cert} variant="secondary">
                {cert}
              </Badge>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("teachesHeading")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {taughtPrograms.map((program) => (
              <Button key={program.id} variant="outline" size="sm" asChild>
                {program.category === "language" ? (
                  <Link
                    href={{
                      pathname: "/program/bahasa/[language]",
                      params: { language: program.slug },
                    }}
                  >
                    <ProgramIcon
                      slug={program.slug}
                      category={program.category}
                      flagEmoji={program.flagEmoji}
                      size="xs"
                    />
                    <span>{getLocalizedText(program.name, locale)}</span>
                  </Link>
                ) : (
                  <Link
                    href={{
                      pathname: "/program/bimbel/[level]",
                      params: { level: program.slug },
                    }}
                  >
                    <ProgramIcon
                      slug={program.slug}
                      category={program.category}
                      flagEmoji={program.flagEmoji}
                      size="xs"
                    />
                    <span>{getLocalizedText(program.name, locale)}</span>
                  </Link>
                )}
              </Button>
            ))}
          </CardContent>
        </Card>
      </div>

      {tutorClasses.length > 0 && (
        <section className="mt-10">
          <h2 className="font-heading text-brand-primary text-2xl font-bold">
            {t("classesHeading")}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {tutorClasses.map((cls) => (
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
                    {tCommon(`deliveryLabels.${cls.delivery}`)}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
