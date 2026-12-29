"use client";

import { useState, useTransition } from "react";
import { CheckCircle2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { registerAction } from "@/server/actions/auth";

export function RegisterForm() {
  const locale = useLocale() as Locale;
  const t = useTranslations("Auth");

  const [isPending, startTransition] = useTransition();
  const [accountType, setAccountType] = useState<"parent" | "student">("parent");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ email: string; devVerifyUrl?: string } | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    const formData = new FormData(event.currentTarget);
    const payload = {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      password: String(formData.get("password") ?? ""),
      accountType,
      consent: formData.get("consent") === "on",
      locale,
    };

    startTransition(async () => {
      const result = await registerAction(payload);
      if (!result.ok) {
        setErrorMsg(result.error.message);
        return;
      }
      setSuccess({
        email: result.data.email,
        devVerifyUrl: result.data.devVerifyUrl,
      });
    });
  }

  if (success) {
    return (
      <div
        role="status"
        data-testid="register-success"
        className="border-status-success/30 bg-status-success/10 space-y-4 rounded-xl border p-6"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#14532D]" aria-hidden="true" />
          <div>
            <h2 className="font-heading text-text-strong text-lg font-bold">
              {t("registerSuccessTitle")}
            </h2>
            <p className="text-text-body mt-1 text-sm">
              {t("registerSuccessDesc", { email: success.email })}
            </p>
          </div>
        </div>

        {success.devVerifyUrl && (
          <div className="border-brand-primary/20 rounded-lg border bg-white p-4 text-sm">
            <p className="text-text-strong font-medium">{t("devPreviewNotice")}</p>
            <a
              href={success.devVerifyUrl}
              data-testid="dev-verify-link"
              className="text-brand-primary mt-2 inline-block font-bold underline"
            >
              {t("devOpenVerifyLink")}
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

      <fieldset>
        <legend className="text-text-strong block text-sm font-medium">
          {t("accountTypeLabel")}
        </legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setAccountType("parent")}
            aria-pressed={accountType === "parent"}
            className={
              accountType === "parent"
                ? "border-brand-primary bg-surface-tint cursor-pointer rounded-xl border-2 p-3.5 text-left"
                : "border-border hover:bg-surface-tint/40 cursor-pointer rounded-xl border bg-white p-3.5 text-left"
            }
          >
            <p className="font-heading text-brand-primary text-sm font-bold">
              {t("accountTypeParent")}
            </p>
            <p className="text-text-body mt-1 text-xs">{t("accountTypeParentDesc")}</p>
          </button>

          <button
            type="button"
            onClick={() => setAccountType("student")}
            aria-pressed={accountType === "student"}
            className={
              accountType === "student"
                ? "border-brand-primary bg-surface-tint cursor-pointer rounded-xl border-2 p-3.5 text-left"
                : "border-border hover:bg-surface-tint/40 cursor-pointer rounded-xl border bg-white p-3.5 text-left"
            }
          >
            <p className="font-heading text-brand-primary text-sm font-bold">
              {t("accountTypeStudent")}
            </p>
            <p className="text-text-body mt-1 text-xs">{t("accountTypeStudentDesc")}</p>
          </button>
        </div>
      </fieldset>

      <div>
        <label htmlFor="reg-name" className="text-text-strong block text-sm font-medium">
          {t("nameLabel")}
        </label>
        <input
          id="reg-name"
          name="name"
          type="text"
          autoComplete="name"
          required
          minLength={2}
          placeholder={t("namePlaceholder")}
          className="border-border text-text-strong focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="reg-email" className="text-text-strong block text-sm font-medium">
            {t("emailLabel")}
          </label>
          <input
            id="reg-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder={t("emailPlaceholder")}
            className="border-border text-text-strong focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="reg-phone" className="text-text-strong block text-sm font-medium">
            {t("phoneLabel")}
          </label>
          <input
            id="reg-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            placeholder={t("phonePlaceholder")}
            className="border-border text-text-strong focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="reg-password" className="text-text-strong block text-sm font-medium">
          {t("passwordLabel")}
        </label>
        <input
          id="reg-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="border-border text-text-strong focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
        />
        <p className="text-muted-foreground mt-1 text-xs">{t("passwordHint")}</p>
      </div>

      <label className="text-text-body flex min-h-11 cursor-pointer items-start gap-2.5 text-sm">
        <input
          type="checkbox"
          name="consent"
          required
          className="border-border accent-brand-primary mt-1 h-4 w-4 rounded"
        />
        <span>{t("consentLabel")}</span>
      </label>

      <Button type="submit" variant="cta" disabled={isPending} className="w-full">
        {isPending ? t("registering") : t("registerButton")}
      </Button>

      <p className="text-text-body pt-2 text-center text-sm">
        {t("hasAccountPrompt")}{" "}
        <Link href="/masuk" className="text-brand-primary font-semibold hover:underline">
          {t("loginLink")}
        </Link>
      </p>
    </form>
  );
}
