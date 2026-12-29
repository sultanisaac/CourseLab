import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TrialBookingWizard } from "@/components/booking/TrialBookingWizard";
import { Skeleton } from "@/components/ui/skeleton";
import type { Locale } from "@/i18n/routing";
import { buildPageMetadata } from "@/lib/seo";
import { getCurrentUser } from "@/server/auth/session";
import {
  getAllBranches,
  getAllClasses,
  getAllPrograms,
  getBusinessSettings,
} from "@/server/repositories";
import { generatePrivateTrialSlots } from "@/server/services/booking";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "Booking" });
  return buildPageMetadata({
    locale,
    title: t("title"),
    description: t("subtitle"),
    pathId: "/trial",
    pathEn: "/trial",
  });
}

export default async function TrialPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const [t, programs, classes, branches, settings, currentUser] = await Promise.all([
    getTranslations("Booking"),
    getAllPrograms({ activeOnly: true }),
    getAllClasses(),
    getAllBranches({ activeOnly: true }),
    getBusinessSettings(),
    getCurrentUser(),
  ]);

  const privateSlots = generatePrivateTrialSlots();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 max-w-2xl">
        <h1 className="font-heading text-brand-primary text-4xl font-bold">{t("title")}</h1>
        <p className="text-text-body mt-2 text-base">{t("subtitle")}</p>
      </div>

      <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
        <TrialBookingWizard
          programs={programs}
          classes={classes}
          branches={branches}
          privateSlots={privateSlots}
          whatsappNumber={settings.whatsappNumber}
          initialUser={
            currentUser
              ? {
                  name: currentUser.name,
                  email: currentUser.email,
                  phone: currentUser.phone,
                }
              : null
          }
        />
      </Suspense>
    </div>
  );
}
