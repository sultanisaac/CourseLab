import type { Metadata } from "next";
import { Award, Eye, GraduationCap } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { buildPageMetadata } from "@/lib/seo";
import { getAllTutors } from "@/server/repositories";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "Pages.about" });
  return buildPageMetadata({
    locale,
    title: t("title"),
    description: t("subtitle"),
    pathId: "/tentang-kami",
    pathEn: "/about",
  });
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const t = await getTranslations("Pages.about");
  const tCommon = await getTranslations("Common");
  const tutors = (await getAllTutors({ activeOnly: true })).slice(0, 4);

  const pillars = [
    { icon: GraduationCap, title: t("pillar1Title"), desc: t("pillar1Desc") },
    { icon: Award, title: t("pillar2Title"), desc: t("pillar2Desc") },
    { icon: Eye, title: t("pillar3Title"), desc: t("pillar3Desc") },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-heading text-brand-primary text-4xl font-bold">{t("title")}</h1>
        <p className="text-text-body mt-3 text-lg">{t("subtitle")}</p>
      </div>

      <section className="border-border bg-surface-tint mt-10 rounded-2xl border p-6 sm:p-8">
        <h2 className="font-heading text-brand-primary text-2xl font-bold">{t("storyHeading")}</h2>
        <p className="text-text-body mt-3 text-base leading-relaxed">{t("storyP1")}</p>
        <p className="text-text-body mt-3 text-base leading-relaxed">{t("storyP2")}</p>
      </section>

      <section className="mt-12">
        <h2 className="font-heading text-brand-primary text-2xl font-bold">
          {t("pillarsHeading")}
        </h2>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {pillars.map(({ icon: Icon, title, desc }) => (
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
      </section>

      <section className="mt-14">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-heading text-brand-primary text-2xl font-bold">{t("teamHeading")}</h2>
          <Button variant="outline" asChild>
            <Link href="/pengajar">{tCommon("viewAll")}</Link>
          </Button>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {tutors.map((tutor) => (
            <Card key={tutor.id}>
              <CardHeader className="items-center text-center">
                <Image
                  src={tutor.photoUrl}
                  alt={tutor.name}
                  width={64}
                  height={64}
                  className="border-border h-16 w-16 rounded-full border object-cover"
                />
                <CardTitle className="mt-2 text-base">{tutor.name}</CardTitle>
                <Badge variant="secondary">
                  {tCommon("yearsExp", { years: tutor.experienceYears })}
                </Badge>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      <div className="mt-12 flex flex-wrap gap-3">
        <Button variant="cta" asChild>
          <Link href="/trial">{tCommon("bookFreeTrial")}</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/cabang">{tCommon("learnMore")}</Link>
        </Button>
      </div>
    </div>
  );
}
