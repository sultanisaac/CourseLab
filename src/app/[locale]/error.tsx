"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export default function LocaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("ErrorPage");

  useEffect(() => {
    console.error("[CourseLab Error Boundary]", error);
  }, [error]);

  return (
    <div
      role="alert"
      className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center sm:px-6"
    >
      <div className="bg-brand-secondary/10 text-brand-secondary flex h-14 w-14 items-center justify-center rounded-2xl">
        <AlertTriangle className="h-7 w-7" aria-hidden="true" />
      </div>
      <h1 className="font-heading text-brand-primary mt-5 text-3xl font-bold">{t("title")}</h1>
      <p className="text-text-body mt-2 text-sm">{t("description")}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button type="button" variant="cta" onClick={reset}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {t("retry")}
        </Button>
        <Button variant="outline" asChild>
          <Link href="/">{t("backHome")}</Link>
        </Button>
      </div>
    </div>
  );
}
