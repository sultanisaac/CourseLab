import { formatInTimeZone } from "date-fns-tz";
import { enUS, id as idLocale } from "date-fns/locale";

export type AppLocale = "id" | "en";

export const JAKARTA_TIMEZONE = "Asia/Jakarta";

/**
 * Format integer IDR amount according to locale:
 * - id: "Rp 1.250.000"
 * - en: "IDR 1,250,000"
 */
export function formatIDR(amount: number, locale: AppLocale): string {
  const rounded = Math.round(amount);
  const absFormatted = new Intl.NumberFormat(locale === "id" ? "id-ID" : "en-US", {
    maximumFractionDigits: 0,
  }).format(Math.abs(rounded));
  const sign = rounded < 0 ? "-" : "";

  if (locale === "id") {
    return `${sign}Rp ${absFormatted}`;
  }

  return `${sign}IDR ${absFormatted}`;
}

/**
 * Format a UTC Date or epoch ms in Asia/Jakarta (WIB) timezone.
 */
export function formatJakartaDate(
  date: Date | number,
  locale: AppLocale,
  pattern = "d MMM yyyy",
): string {
  return formatInTimeZone(date, JAKARTA_TIMEZONE, pattern, {
    locale: locale === "id" ? idLocale : enUS,
  });
}

/**
 * Format a UTC Date or epoch ms as date + time in WIB.
 */
export function formatJakartaDateTime(date: Date | number, locale: AppLocale): string {
  const formatted = formatInTimeZone(date, JAKARTA_TIMEZONE, "d MMM yyyy, HH:mm", {
    locale: locale === "id" ? idLocale : enUS,
  });
  return `${formatted} WIB`;
}

/**
 * Format day of week (0 = Sunday .. 6 = Saturday) in the requested locale.
 */
export function formatDayOfWeek(dayOfWeek: number, locale: AppLocale): string {
  const daysId = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;
  const daysEn = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ] as const;
  const index = ((dayOfWeek % 7) + 7) % 7;
  return locale === "id" ? (daysId[index] ?? "Senin") : (daysEn[index] ?? "Monday");
}
