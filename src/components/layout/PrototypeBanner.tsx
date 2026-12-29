"use client";

import { useEffect, useState } from "react";
import { FlaskConical, X } from "lucide-react";
import { useTranslations } from "next-intl";

const STORAGE_KEY = "cl_prototype_banner_dismissed";

export function PrototypeBanner() {
  const t = useTranslations("PrototypeBanner");
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(STORAGE_KEY) === "1") {
        setDismissed(true);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  function handleDismiss() {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore storage access errors
    }
  }

  if (dismissed) return null;

  return (
    <div
      role="region"
      aria-label={t("badge")}
      data-testid="prototype-banner"
      className="border-b border-[#B45309]/25 bg-[#FEF3C7] text-[#78350F]"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6 sm:text-sm lg:px-8">
        <div className="flex min-w-0 items-center gap-2">
          <FlaskConical className="h-4 w-4 shrink-0 text-[#92400E]" aria-hidden="true" />
          <span className="shrink-0 rounded bg-[#92400E] px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
            {t("badge")}
          </span>
          <p className="min-w-0 leading-snug font-medium break-words">{t("message")}</p>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label={t("dismissLabel")}
          title={t("dismissLabel")}
          data-testid="prototype-banner-close"
          className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#78350F] transition-colors hover:bg-[#FDE68A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#92400E]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
