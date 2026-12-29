import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { getLocalizedText } from "@/lib/schemas/common";
import { getAllAnnouncements } from "@/server/repositories";
import { AnnouncementBannerClient } from "./AnnouncementBannerClient";

export async function AnnouncementBanner({ locale }: { locale: Locale }) {
  const [tNav, announcements] = await Promise.all([
    getTranslations("Nav"),
    getAllAnnouncements({ activeOnly: true }),
  ]);

  const latest = announcements[0];
  if (!latest) return null;

  return (
    <AnnouncementBannerClient
      id={latest.id}
      title={getLocalizedText(latest.title, locale)}
      ctaLabel={tNav("trial")}
    />
  );
}
