"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { loginAction, resendVerificationAction } from "@/server/actions/auth";

export interface DemoAccountPreset {
  role: "parent" | "student" | "tutor" | "admin";
  label: string;
  email: string;
  password: string;
}

interface LoginFormProps {
  demoAccounts?: DemoAccountPreset[];
}

export function LoginForm({ demoAccounts = [] }: LoginFormProps) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const t = useTranslations("Auth");
  const tPortals = useTranslations("Portals");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [needsVerifyEmail, setNeedsVerifyEmail] = useState<string | null>(null);
  const [resendInfo, setResendInfo] = useState<{ sent: boolean; devUrl?: string } | null>(null);

  function submitCredentials(targetEmail: string, targetPassword: string) {
    setErrorMsg(null);
    setNeedsVerifyEmail(null);
    setResendInfo(null);

    startTransition(async () => {
      const result = await loginAction({
        email: targetEmail.trim(),
        password: targetPassword,
        locale,
      });
      if (!result.ok) {
        setErrorMsg(result.error.message);
        if (result.error.code === "EMAIL_NOT_VERIFIED") {
          setNeedsVerifyEmail(targetEmail.trim());
        }
        return;
      }

      router.replace(result.data.redirectPath, { locale: result.data.locale });
      router.refresh();
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submitCredentials(email, password);
  }

  function handleResend() {
    if (!needsVerifyEmail) return;
    startTransition(async () => {
      const res = await resendVerificationAction({ email: needsVerifyEmail, locale });
      if (res.ok) {
        setResendInfo({ sent: true, devUrl: res.data.devVerifyUrl });
      } else {
        setErrorMsg(res.error.message);
      }
    });
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {errorMsg && (
          <div
            role="alert"
            data-testid="auth-error"
            className="border-brand-secondary/30 bg-brand-secondary/10 text-brand-secondary-dark rounded-lg border px-4 py-3 text-sm font-medium"
          >
            <p>{errorMsg}</p>
            {needsVerifyEmail && (
              <button
                type="button"
                onClick={handleResend}
                disabled={isPending}
                className="text-brand-primary mt-2 cursor-pointer text-xs font-bold underline"
              >
                {t("resendVerifyButton")}
              </button>
            )}
          </div>
        )}

        {resendInfo?.sent && (
          <div
            role="status"
            className="border-status-success/30 bg-status-success/10 text-text-body rounded-lg border px-4 py-3 text-sm"
          >
            <p>{t("resendVerifySent")}</p>
            {resendInfo.devUrl && (
              <p className="mt-2">
                <a
                  href={resendInfo.devUrl}
                  data-testid="dev-verify-link"
                  className="text-brand-primary font-semibold underline"
                >
                  {t("devOpenVerifyLink")}
                </a>
              </p>
            )}
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="text-text-strong block text-sm font-medium">
            {t("emailLabel")}
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("emailPlaceholder")}
            className="border-border text-text-strong focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="login-password" className="text-text-strong block text-sm font-medium">
              {t("passwordLabel")}
            </label>
            <Link
              href="/lupa-password"
              className="text-brand-primary text-xs font-semibold hover:underline"
            >
              {t("forgotPasswordLink")}
            </Link>
          </div>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="border-border text-text-strong focus:border-brand-primary focus:ring-brand-primary/20 mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm focus:ring-2 focus:outline-none"
          />
        </div>

        <Button type="submit" disabled={isPending} className="w-full">
          {isPending ? t("loggingIn") : t("loginButton")}
        </Button>

        <p className="text-text-body pt-2 text-center text-sm">
          {t("noAccountPrompt")}{" "}
          <Link href="/daftar" className="text-brand-primary font-semibold hover:underline">
            {t("registerLink")}
          </Link>
        </p>
      </form>

      {demoAccounts.length > 0 && (
        <div
          data-testid="demo-quick-login"
          className="border-brand-primary/20 bg-surface-tint/60 rounded-xl border p-4"
        >
          <p className="font-heading text-brand-primary text-sm font-bold">
            {tPortals("quickLoginTitle")}
          </p>
          <p className="text-text-body mt-0.5 text-xs">{tPortals("quickLoginSubtitle")}</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {demoAccounts.map((acct) => (
              <button
                key={acct.role}
                type="button"
                disabled={isPending}
                data-testid={`quick-login-${acct.role}`}
                onClick={() => {
                  setEmail(acct.email);
                  setPassword(acct.password);
                  submitCredentials(acct.email, acct.password);
                }}
                className="border-border hover:border-brand-primary hover:bg-surface-tint flex min-h-12 min-w-0 cursor-pointer flex-col items-start rounded-lg border bg-white px-3 py-2 text-left transition-colors"
              >
                <span className="text-brand-primary text-xs font-bold">{acct.label}</span>
                <span className="text-muted-foreground font-mono text-[11px] break-all">
                  {acct.email}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
