"use client";

import { useState, useTransition } from "react";
import { CheckCircle2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { forgotPasswordAction } from "@/server/actions/auth";

export function ForgotPasswordForm() {
  const locale = useLocale() as Locale;
  const t = useTranslations("Auth");

  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [done, setDone] = useState<{ devResetUrl?: string } | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();

    startTransition(async () => {
      const result = await forgotPasswordAction({ email, locale });
      if (!result.ok) {
        setErrorMsg(result.error.message);
        return;
      }
      setDone({ devResetUrl: result.data.devResetUrl });
    });
  }

  if (done) {
    return (
      <div
        role="status"
        data-testid="forgot-success"
        className="border-status-success/30 bg-status-success/10 space-y-4 rounded-xl border p-6"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#14532D]" aria-hidden="true" />
          <div>
            <h2 className="font-heading text-text-strong text-lg font-bold">
              {t("forgotSuccessTitle")}
            </h2>
            <p className="text-text-body mt-1 text-sm">{t("forgotSuccessDesc")}</p>
          </div>
        </div>

        {done.devResetUrl && (
          <div className="border-brand-primary/20 rounded-lg border bg-white p-4 text-sm">
            <p className="text-text-strong font-medium">{t("devPreviewNotice")}</p>
            <a
              href={done.devResetUrl}
              data-testid="dev-reset-link"
              className="text-brand-primary mt-2 inline-block font-bold underline"
            >
              {t("devOpenResetLink")}
            </a>
          </div>
        )}

        <Button variant="outline" asChild>
          <Link href="/masuk">{t("loginLink")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {errorMsg && (
        <div
          role="alert"
          data-testid="auth-error"
          className="border-brand-secondary/30 bg-brand-secondary/10 text-brand-secondary-dark rounded-lg border px-4 py-3 text-sm font-medium"
        >
          {errorMsg}
        </div>
      )}

      <div>
        <label htmlFor="forgot-email" className="text-text-strong block text-sm font-medium">
          {t("emailLabel")}
        </label>
        <input
          id="forgot-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder={t("emailPlaceholder")}
          className="border-border text-text-strong focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
        />
      </div>

      <Button type="submit" disabled={isPending} className="w-full">
        {isPending ? t("sending") : t("forgotButton")}
      </Button>

      <p className="text-text-body pt-2 text-center text-sm">
        <Link href="/masuk" className="text-brand-primary font-semibold hover:underline">
          {t("loginLink")}
        </Link>
      </p>
    </form>
  );
}
