"use client";

import { useState, useTransition } from "react";
import { CheckCircle2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { resetPasswordAction } from "@/server/actions/auth";

interface ResetPasswordFormProps {
  token: string;
}

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const locale = useLocale() as Locale;
  const t = useTranslations("Auth");

  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    startTransition(async () => {
      const result = await resetPasswordAction({
        token,
        password,
        confirmPassword,
        locale,
      });
      if (!result.ok) {
        setErrorMsg(result.error.message);
        return;
      }
      setSuccess(true);
    });
  }

  if (success) {
    return (
      <div
        role="status"
        data-testid="reset-success"
        className="border-status-success/30 bg-status-success/10 space-y-4 rounded-xl border p-6"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#14532D]" aria-hidden="true" />
          <div>
            <h2 className="font-heading text-text-strong text-lg font-bold">
              {t("resetSuccessTitle")}
            </h2>
            <p className="text-text-body mt-1 text-sm">{t("resetSuccessDesc")}</p>
          </div>
        </div>
        <Button asChild>
          <Link href="/masuk">{t("loginButton")}</Link>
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
        <label htmlFor="reset-password" className="text-text-strong block text-sm font-medium">
          {t("passwordLabel")}
        </label>
        <input
          id="reset-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="border-border text-text-strong focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
        />
        <p className="text-muted-foreground mt-1 text-xs">{t("passwordHint")}</p>
      </div>

      <div>
        <label htmlFor="reset-confirm" className="text-text-strong block text-sm font-medium">
          {t("confirmPasswordLabel")}
        </label>
        <input
          id="reset-confirm"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="border-border text-text-strong focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
        />
      </div>

      <Button type="submit" disabled={isPending} className="w-full">
        {isPending ? t("saving") : t("resetButton")}
      </Button>
    </form>
  );
}
