import type { Metadata } from "next";
import { Check, CreditCard, Percent } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FaqAccordion } from "@/components/marketing/FaqAccordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { buildPageMetadata } from "@/lib/seo";
import { getAllFaqs, getAllPackages, getBusinessSettings } from "@/server/repositories";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "Pages.pricing" });
  return buildPageMetadata({
    locale,
    title: t("title"),
    description: t("description"),
    pathId: "/harga",
    pathEn: "/pricing",
  });
}

export default async function PricingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const t = await getTranslations("Pages.pricing");
  const tCommon = await getTranslations("Common");

  const [packages, settings, paymentFaqs] = await Promise.all([
    getAllPackages({ activeOnly: true }),
    getBusinessSettings(),
    getAllFaqs({ activeOnly: true, category: "payment" }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-heading text-brand-primary text-4xl font-bold">{t("title")}</h1>
        <p className="text-text-body mt-2 text-base">{t("description")}</p>
      </div>

      {/* Pricing Cards */}
      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {packages.map((pkg) => (
          <Card
            key={pkg.id}
            className={
              pkg.featured
                ? "border-brand-primary flex flex-col justify-between border-2 shadow-md"
                : "flex flex-col justify-between"
            }
          >
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <Badge variant="secondary">{tCommon(`formatLabels.${pkg.format}`)}</Badge>
                {pkg.featured && <Badge variant="default">{t("popularBadge")}</Badge>}
              </div>
              <CardTitle className="mt-2">{getLocalizedText(pkg.name, locale)}</CardTitle>
              <CardDescription>{getLocalizedText(pkg.description, locale)}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-1">
                <span className="font-heading text-brand-primary text-3xl font-bold">
                  {formatIDR(pkg.priceMonthly, locale)}
                </span>
                <span className="text-muted-foreground text-sm">{tCommon("perMonth")}</span>
              </div>
              <p className="text-text-body mt-2 text-sm font-medium">
                {tCommon("sessionsPerMonth", { count: pkg.sessionsPerMonth })} • {pkg.durationMin}{" "}
                min
              </p>
            </CardContent>
            <CardFooter>
              <Button variant={pkg.featured ? "cta" : "default"} asChild className="w-full">
                <Link href="/trial">{t("cta")}</Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      {/* Format Comparison Table */}
      <section className="mt-16">
        <h2 className="font-heading text-brand-primary text-2xl font-bold">
          {t("comparisonTitle")}
        </h2>
        <div className="border-border mt-5 overflow-x-auto rounded-xl border bg-white">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-border bg-surface-tint text-brand-primary border-b">
                <th className="font-heading p-4 font-bold">{t("colFeature")}</th>
                <th className="font-heading p-4 font-bold">{t("colGroup")}</th>
                <th className="font-heading p-4 font-bold">{t("colSemi")}</th>
                <th className="font-heading p-4 font-bold">{t("colPrivate")}</th>
              </tr>
            </thead>
            <tbody className="divide-border divide-y">
              <tr>
                <td className="text-text-strong p-4 font-medium">{t("rowClassSize")}</td>
                <td className="p-4">5–12</td>
                <td className="p-4">2–4</td>
                <td className="p-4">1-on-1</td>
              </tr>
              <tr>
                <td className="text-text-strong p-4 font-medium">{t("rowSchedule")}</td>
                <td className="p-4">{t("rowScheduleGroup")}</td>
                <td className="p-4">{t("rowScheduleSemi")}</td>
                <td className="p-4">{t("rowSchedulePrivate")}</td>
              </tr>
              <tr>
                <td className="text-text-strong p-4 font-medium">{t("rowCurriculum")}</td>
                <td className="p-4">{t("rowCurriculumGroup")}</td>
                <td className="p-4">{t("rowCurriculumSemi")}</td>
                <td className="p-4">{t("rowCurriculumPrivate")}</td>
              </tr>
              <tr>
                <td className="text-text-strong p-4 font-medium">{t("rowPortal")}</td>
                <td className="p-4">
                  <span className="text-status-success inline-flex items-center gap-1.5 font-medium">
                    <Check className="h-4 w-4" aria-hidden="true" />
                    {t("rowIncluded")}
                  </span>
                </td>
                <td className="p-4">
                  <span className="text-status-success inline-flex items-center gap-1.5 font-medium">
                    <Check className="h-4 w-4" aria-hidden="true" />
                    {t("rowIncluded")}
                  </span>
                </td>
                <td className="p-4">
                  <span className="text-status-success inline-flex items-center gap-1.5 font-medium">
                    <Check className="h-4 w-4" aria-hidden="true" />
                    {t("rowIncluded")}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Discounts & Payment Methods */}
      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        <Card className="border-brand-primary/20 bg-surface-tint">
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <Percent className="text-brand-primary h-5 w-5" aria-hidden="true" />
              <CardTitle>{t("discountTitle")}</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="text-text-body space-y-3 text-sm">
            <p>{t("discountSibling", { percent: settings.siblingDiscountPercent })}</p>
            <p>{t("discountMulti", { percent: settings.multiCourseDiscountPercent })}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <CreditCard className="text-brand-primary h-5 w-5" aria-hidden="true" />
              <CardTitle>{t("paymentMethodsTitle")}</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="text-text-body text-sm leading-relaxed">
            <p>{t("paymentMethodsDesc")}</p>
          </CardContent>
        </Card>
      </div>

      {/* Payment FAQs */}
      {paymentFaqs.length > 0 && (
        <section className="mt-14 max-w-4xl">
          <h2 className="font-heading text-brand-primary text-2xl font-bold">{t("faqTitle")}</h2>
          <div className="mt-4">
            <FaqAccordion items={paymentFaqs} locale={locale} />
          </div>
        </section>
      )}
    </div>
  );
}
