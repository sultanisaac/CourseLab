"use client";

import { useTransition } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { CountryFlag, type FlagCode } from "@/components/ui/CountryFlag";
import { usePathname, useRouter } from "@/i18n/navigation";
import { type Locale, LOCALE_COOKIE_MAX_AGE, LOCALE_COOKIE_NAME, LOCALES } from "@/i18n/routing";
import { cn } from "@/lib/utils";

const LOCALE_META: Record<Locale, { short: string; flagCode: FlagCode; label: string }> = {
  id: { short: "ID", flagCode: "id", label: "ID (Bahasa Indonesia)" },
  en: { short: "EN", flagCode: "gb", label: "EN (English)" },
};

interface LanguageSwitcherProps {
  className?: string;
}

export function LanguageSwitcher({ className }: LanguageSwitcherProps) {
  const activeLocale = useLocale() as Locale;
  const t = useTranslations("Common");
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  function handleSelectLocale(nextLocale: Locale) {
    if (nextLocale === activeLocale) return;

    // Persist preference immediately so closing the tab or visiting "/" preserves the choice.
    document.cookie = `${LOCALE_COOKIE_NAME}=${nextLocale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax`;

    const query: Record<string, string> = {};
    searchParams.forEach((value, key) => {
      query[key] = value;
    });
    const hasQuery = Object.keys(query).length > 0;

    startTransition(() => {
      if (pathname === "/program/bahasa/[language]" && typeof params.language === "string") {
        router.replace(
          {
            pathname: "/program/bahasa/[language]",
            params: { language: params.language },
            ...(hasQuery ? { query } : {}),
          },
          { locale: nextLocale },
        );
        return;
      }

      if (pathname === "/program/bimbel/[level]" && typeof params.level === "string") {
        router.replace(
          {
            pathname: "/program/bimbel/[level]",
            params: { level: params.level },
            ...(hasQuery ? { query } : {}),
          },
          { locale: nextLocale },
        );
        return;
      }

      if (pathname === "/pengajar/[slug]" && typeof params.slug === "string") {
        router.replace(
          {
            pathname: "/pengajar/[slug]",
            params: { slug: params.slug },
            ...(hasQuery ? { query } : {}),
          },
          { locale: nextLocale },
        );
        return;
      }

      if (pathname === "/blog/[slug]" && typeof params.slug === "string") {
        router.replace(
          {
            pathname: "/blog/[slug]",
            params: { slug: params.slug },
            ...(hasQuery ? { query } : {}),
          },
          { locale: nextLocale },
        );
        return;
      }

      if (pathname === "/checkout-simulator/[xenditId]" && typeof params.xenditId === "string") {
        router.replace(
          {
            pathname: "/checkout-simulator/[xenditId]",
            params: { xenditId: params.xenditId },
            ...(hasQuery ? { query } : {}),
          },
          { locale: nextLocale },
        );
        return;
      }

      if (pathname === "/tutor/kelas/[sessionId]" && typeof params.sessionId === "string") {
        router.replace(
          {
            pathname: "/tutor/kelas/[sessionId]",
            params: { sessionId: params.sessionId },
            ...(hasQuery ? { query } : {}),
          },
          { locale: nextLocale },
        );
        return;
      }

      // Static routes (or fallback to "/" for unmatched 404 paths)
      const staticPathname = pathname.includes("[")
        ? "/"
        : (pathname as Exclude<
            typeof pathname,
            | "/program/bahasa/[language]"
            | "/program/bimbel/[level]"
            | "/pengajar/[slug]"
            | "/blog/[slug]"
            | "/checkout-simulator/[xenditId]"
            | "/tutor/kelas/[sessionId]"
          >);

      router.replace(hasQuery ? { pathname: staticPathname, query } : staticPathname, {
        locale: nextLocale,
      });
    });
  }

  return (
    <div
      role="group"
      aria-label={t("languageSwitcherLabel")}
      data-testid="language-switcher"
      className={cn(
        "border-border bg-surface-tint/60 inline-flex items-center rounded-lg border p-0.5",
        className,
      )}
    >
      {LOCALES.map((loc) => {
        const meta = LOCALE_META[loc];
        const isActive = loc === activeLocale;
        return (
          <button
            key={loc}
            type="button"
            disabled={isPending}
            onClick={() => handleSelectLocale(loc)}
            aria-label={meta.label}
            aria-pressed={isActive}
            data-testid={`locale-switch-${loc}`}
            className={cn(
              "inline-flex min-h-10 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors",
              isActive
                ? "bg-brand-primary text-white shadow-xs"
                : "text-brand-primary hover:bg-white",
            )}
          >
            <CountryFlag code={meta.flagCode} size="xs" />
            <span>{meta.short}</span>
          </button>
        );
      })}
    </div>
  );
}
