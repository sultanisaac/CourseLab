import type { Metadata } from "next";
import { AlertCircle, CheckCircle2, Mail } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ResendVerificationForm } from "@/components/auth/ResendVerificationForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { buildPageMetadata } from "@/lib/seo";
import { verifyEmailByToken } from "@/server/services/auth";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "Auth" });
  return buildPageMetadata({
    locale,
    title: t("verifyTitle"),
    description: t("verifyPendingDesc"),
    pathId: "/verifikasi-email",
    pathEn: "/verify-email",
  });
}

export default async function VerifyEmailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { locale } = (await params) as { locale: Locale };
  const { token } = await searchParams;
  setRequestLocale(locale);

  const t = await getTranslations("Auth");
  const verificationResult = token ? await verifyEmailByToken(token, locale) : null;

  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:px-6">
      <Card>
        <CardHeader>
          <h1 className="font-heading text-brand-primary text-3xl font-bold">{t("verifyTitle")}</h1>
        </CardHeader>
        <CardContent className="space-y-5">
          {verificationResult?.ok && (
            <div
              role="status"
              data-testid="verify-success"
              className="border-status-success/30 bg-status-success/10 space-y-4 rounded-xl border p-5"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-6 w-6 shrink-0 text-[#14532D]"
                  aria-hidden="true"
                />
                <div>
                  <h2 className="font-heading text-text-strong text-lg font-bold">
                    {t("verifySuccessTitle")}
                  </h2>
                  <p className="text-text-body mt-1 text-sm">
                    {t("verifySuccessDesc", { email: verificationResult.data.email })}
                  </p>
                </div>
              </div>
              <Button asChild>
                <Link href="/masuk">{t("loginButton")}</Link>
              </Button>
            </div>
          )}

          {verificationResult && !verificationResult.ok && (
            <div className="space-y-4">
              <div
                role="alert"
                data-testid="verify-error"
                className="border-brand-secondary/30 bg-brand-secondary/10 flex items-start gap-3 rounded-xl border p-5"
              >
                <AlertCircle
                  className="text-brand-secondary-dark mt-0.5 h-6 w-6 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <h2 className="font-heading text-brand-secondary-dark text-lg font-bold">
                    {t("verifyErrorTitle")}
                  </h2>
                  <p className="text-text-body mt-1 text-sm">{verificationResult.error.message}</p>
                </div>
              </div>
              <ResendVerificationForm />
            </div>
          )}

          {!verificationResult && (
            <div className="space-y-4">
              <div className="border-border bg-surface-tint flex items-start gap-3 rounded-xl border p-5">
                <Mail className="text-brand-primary mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
                <div>
                  <h2 className="font-heading text-brand-primary text-lg font-bold">
                    {t("verifyPendingTitle")}
                  </h2>
                  <p className="text-text-body mt-1 text-sm">{t("verifyPendingDesc")}</p>
                </div>
              </div>
              <ResendVerificationForm />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
