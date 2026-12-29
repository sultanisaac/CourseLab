import { defineRouting } from "next-intl/routing";

export const LOCALES = ["id", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "id";
export const LOCALE_COOKIE_NAME = "NEXT_LOCALE";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: "always",
  localeDetection: false,
  // Managed explicitly by LanguageSwitcher and top-level document navigations in middleware
  // so background Next.js RSC/prefetch requests can never overwrite the user's locale choice.
  localeCookie: false,
  pathnames: {
    "/": "/",
    "/program": {
      id: "/program",
      en: "/programs",
    },
    "/program/bahasa/[language]": {
      id: "/program/bahasa/[language]",
      en: "/programs/languages/[language]",
    },
    "/program/bimbel/[level]": {
      id: "/program/bimbel/[level]",
      en: "/programs/tutoring/[level]",
    },
    "/jadwal": {
      id: "/jadwal",
      en: "/schedule",
    },
    "/harga": {
      id: "/harga",
      en: "/pricing",
    },
    "/tes-penempatan": {
      id: "/tes-penempatan",
      en: "/placement-test",
    },
    "/trial": {
      id: "/trial",
      en: "/trial",
    },
    "/pengajar": {
      id: "/pengajar",
      en: "/tutors",
    },
    "/pengajar/[slug]": {
      id: "/pengajar/[slug]",
      en: "/tutors/[slug]",
    },
    "/cabang": {
      id: "/cabang",
      en: "/branches",
    },
    "/testimoni": {
      id: "/testimoni",
      en: "/testimonials",
    },
    "/blog": {
      id: "/blog",
      en: "/blog",
    },
    "/blog/[slug]": {
      id: "/blog/[slug]",
      en: "/blog/[slug]",
    },
    "/tentang-kami": {
      id: "/tentang-kami",
      en: "/about",
    },
    "/faq": {
      id: "/faq",
      en: "/faq",
    },
    "/kontak": {
      id: "/kontak",
      en: "/contact",
    },
    "/kebijakan-privasi": {
      id: "/kebijakan-privasi",
      en: "/privacy-policy",
    },
    "/syarat-ketentuan": {
      id: "/syarat-ketentuan",
      en: "/terms-and-conditions",
    },
    "/kebijakan-refund": {
      id: "/kebijakan-refund",
      en: "/refund-policy",
    },
    "/masuk": {
      id: "/masuk",
      en: "/login",
    },
    "/daftar": {
      id: "/daftar",
      en: "/register",
    },
    "/verifikasi-email": {
      id: "/verifikasi-email",
      en: "/verify-email",
    },
    "/lupa-password": {
      id: "/lupa-password",
      en: "/forgot-password",
    },
    "/reset-password": {
      id: "/reset-password",
      en: "/reset-password",
    },
    "/portal": "/portal",
    "/portal/jadwal": {
      id: "/portal/jadwal",
      en: "/portal/schedule",
    },
    "/portal/progres": {
      id: "/portal/progres",
      en: "/portal/progress",
    },
    "/portal/tagihan": {
      id: "/portal/tagihan",
      en: "/portal/invoices",
    },
    "/portal/langganan": {
      id: "/portal/langganan",
      en: "/portal/enrollments",
    },
    "/portal/anak": {
      id: "/portal/anak",
      en: "/portal/children",
    },
    "/portal/profil": {
      id: "/portal/profil",
      en: "/portal/profile",
    },
    "/tutor": "/tutor",
    "/tutor/kelas/[sessionId]": "/tutor/kelas/[sessionId]",
    "/tutor/siswa": "/tutor/siswa",
    "/tutor/ketersediaan": "/tutor/ketersediaan",
    "/admin": "/admin",
    "/admin/program": "/admin/program",
    "/admin/kelas": "/admin/kelas",
    "/admin/trial": "/admin/trial",
    "/admin/siswa": "/admin/siswa",
    "/admin/pengajar": "/admin/pengajar",
    "/admin/tagihan": "/admin/tagihan",
    "/admin/konten": "/admin/konten",
    "/admin/pengaturan": "/admin/pengaturan",
    "/checkout-simulator/[xenditId]": "/checkout-simulator/[xenditId]",
  },
});

export type AppPathname = keyof typeof routing.pathnames;

export function isValidLocale(value: string | undefined): value is Locale {
  return value === "id" || value === "en";
}
