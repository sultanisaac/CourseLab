"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/routing";
import { resendVerificationAction } from "@/server/actions/auth";

export function ResendVerificationForm() {
  const locale = useLocale() as Locale;
  const t = useTranslations("Auth");
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<{
    message: string;
    devUrl?: string;
    isError?: boolean;
  } | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();

    startTransition(async () => {
      const res = await resendVerificationAction({ email, locale });
      if (!res.ok) {
        setStatus({ message: res.error.message, isError: true });
        return;
      }
      setStatus({ message: t("resendVerifySent"), devUrl: res.data.devVerifyUrl });
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
      {status && (
        <div
          role={status.isError ? "alert" : "status"}
          className={
            status.isError
              ? "border-brand-secondary/30 bg-brand-secondary/10 text-brand-secondary-dark rounded-lg border px-4 py-3 text-sm"
              : "border-status-success/30 bg-status-success/10 text-text-body rounded-lg border px-4 py-3 text-sm"
          }
        >
          <p>{status.message}</p>
          {status.devUrl && (
            <a
              href={status.devUrl}
              className="text-brand-primary mt-2 inline-block font-bold underline"
            >
              {t("devOpenVerifyLink")}
            </a>
          )}
        </div>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          name="email"
          type="email"
          required
          aria-label={t("emailLabel")}
          placeholder={t("emailPlaceholder")}
          className="border-border text-text-strong focus:border-brand-primary focus:ring-brand-primary/20 block min-h-11 flex-1 rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
        />
        <Button type="submit" variant="outline" disabled={isPending}>
          {t("resendVerifyButton")}
        </Button>
      </div>
    </form>
  );
}
