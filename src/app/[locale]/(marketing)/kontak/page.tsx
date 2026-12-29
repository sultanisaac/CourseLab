import type { Metadata } from "next";
import { Clock, MapPin, MessageCircle, Phone } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ContactForm } from "@/components/marketing/ContactForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Locale } from "@/i18n/routing";
import { getLocalizedText } from "@/lib/schemas/common";
import { buildPageMetadata } from "@/lib/seo";
import { getAllBranches } from "@/server/repositories";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "Pages.contact" });
  return buildPageMetadata({
    locale,
    title: t("title"),
    description: t("description"),
    pathId: "/kontak",
    pathEn: "/contact",
  });
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const t = await getTranslations("Pages.contact");
  const tWa = await getTranslations("WhatsApp");
  const branches = await getAllBranches({ activeOnly: true });

  const rawNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "6281200000000";
  const digitsOnly = rawNumber.replace(/\D/g, "") || "6281200000000";
  const waHref = `https://wa.me/${digitsOnly}?text=${encodeURIComponent(tWa("prefillMessage"))}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-heading text-brand-primary text-4xl font-bold">{t("title")}</h1>
        <p className="text-text-body mt-2 text-base">{t("description")}</p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>{t("formTitle")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ContactForm />
          </CardContent>
        </Card>

        <div className="space-y-5 lg:col-span-2">
          <Card className="border-brand-primary/20 bg-surface-tint">
            <CardHeader>
              <CardTitle>{t("directChannelsTitle")}</CardTitle>
            </CardHeader>
            <CardContent>
              <Button asChild className="w-full bg-[#15803D] text-white hover:bg-[#166534]">
                <a href={waHref} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  {t("whatsappCta")}
                </a>
              </Button>
            </CardContent>
          </Card>

          {branches.map((branch) => (
            <Card key={branch.id}>
              <CardHeader>
                <CardTitle className="text-base">{getLocalizedText(branch.name, locale)}</CardTitle>
              </CardHeader>
              <CardContent className="text-text-body space-y-1.5 text-sm">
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
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
