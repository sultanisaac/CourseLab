"use client";

import { useState, useTransition } from "react";
import { ArrowRight, KeyRound } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { loginAction, resendVerificationAction } from "@/server/actions/auth";

export interface DemoAccountPreset {
  role: "parent" | "student" | "tutor" | "admin";
  badge: string;
  label: string;
  description: string;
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
    <div className="space-y-8">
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
          className="border-brand-primary/20 bg-surface-tint/60 rounded-xl border p-4 sm:p-5"
        >
          <div className="flex items-center gap-2">
            <KeyRound className="text-brand-primary h-4 w-4 shrink-0" aria-hidden="true" />
            <h2 className="font-heading text-brand-primary text-base font-bold">
              {tPortals("quickLoginTitle")}
            </h2>
          </div>
          <p className="text-text-body mt-1 text-xs sm:text-sm">{tPortals("quickLoginSubtitle")}</p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {demoAccounts.map((acct) => (
              <div
                key={acct.role}
                className="border-border flex min-w-0 flex-col justify-between rounded-xl border bg-white p-3.5 shadow-2xs"
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <Badge variant={acct.role === "admin" ? "default" : "secondary"}>
                      {acct.badge}
                    </Badge>
                    <span className="text-text-strong text-xs font-semibold">{acct.label}</span>
                  </div>
                  <p className="text-text-body text-xs leading-relaxed">{acct.description}</p>
                  <div className="bg-surface-muted/70 space-y-0.5 rounded-lg px-2.5 py-2 font-mono text-[11px] leading-snug">
                    <p className="text-text-strong break-all">
                      <span className="text-muted-foreground font-sans font-semibold">
                        {tPortals("quickLoginEmail")}:{" "}
                      </span>
                      {acct.email}
                    </p>
                    <p className="text-text-strong break-all">
                      <span className="text-muted-foreground font-sans font-semibold">
                        {tPortals("quickLoginPassword")}:{" "}
                      </span>
                      {acct.password}
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isPending}
                  data-testid={`quick-login-${acct.role}`}
                  onClick={() => {
                    setEmail(acct.email);
                    setPassword(acct.password);
                    submitCredentials(acct.email, acct.password);
                  }}
                  className="mt-3 w-full"
                >
                  <span>{tPortals("quickLoginCta")}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
