"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatIDR } from "@/lib/format";
import type { CoursePackage, Program } from "@/lib/schemas/catalog";
import { getLocalizedText } from "@/lib/schemas/common";
import { createEnrollmentAction } from "@/server/actions/billing";

interface EnrollmentCheckoutFormProps {
  programs: Program[];
  packages: CoursePackage[];
  defaultStudentName: string;
}

export function EnrollmentCheckoutForm({
  programs,
  packages,
  defaultStudentName,
}: EnrollmentCheckoutFormProps) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const t = useTranslations("Billing");

  const [programSlug, setProgramSlug] = useState(programs[0]?.slug ?? "mandarin");
  const [packageId, setPackageId] = useState(packages[0]?.id ?? "");
  const [studentName, setStudentName] = useState(defaultStudentName);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    startTransition(async () => {
      const result = await createEnrollmentAction({
        programSlug,
        packageId,
        studentName: studentName.trim(),
        classId: null,
        locale,
      });

      if (!result.ok) {
        setErrorMsg(result.error.message);
        return;
      }

      const checkoutUrl = result.data.invoice.xenditUrl;
      if (checkoutUrl && checkoutUrl.startsWith("http")) {
        window.location.assign(checkoutUrl);
        return;
      }
      if (checkoutUrl) {
        window.location.assign(checkoutUrl);
        return;
      }

      router.refresh();
    });
  }

  return (
    <Card className="border-brand-primary/20 bg-surface-tint/40">
      <CardHeader>
        <CardTitle>{t("enrollCardTitle")}</CardTitle>
        <CardDescription>{t("enrollCardDesc")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {errorMsg && (
            <div
              role="alert"
              data-testid="enroll-error"
              className="border-brand-secondary/30 bg-brand-secondary/10 text-brand-secondary-dark rounded-lg border px-4 py-3 text-sm font-medium"
            >
              {errorMsg}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="enr-program" className="text-text-strong block text-sm font-medium">
                {t("programLabel")}
              </label>
              <select
                id="enr-program"
                value={programSlug}
                onChange={(e) => setProgramSlug(e.target.value)}
                data-testid="enroll-program-select"
                className="border-border text-text-strong mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-sm"
              >
                {programs.map((program) => (
                  <option key={program.id} value={program.slug}>
                    {program.flagEmoji} {getLocalizedText(program.name, locale)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="enr-package" className="text-text-strong block text-sm font-medium">
                {t("packageLabel")}
              </label>
              <select
                id="enr-package"
                value={packageId}
                onChange={(e) => setPackageId(e.target.value)}
                data-testid="enroll-package-select"
                className="border-border text-text-strong mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-sm"
              >
                {packages.map((pkg) => (
                  <option key={pkg.id} value={pkg.id}>
                    {getLocalizedText(pkg.name, locale)} ({formatIDR(pkg.priceMonthly, locale)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="enr-student" className="text-text-strong block text-sm font-medium">
                {t("studentNameLabel")}
              </label>
              <input
                id="enr-student"
                type="text"
                required
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder={t("studentNamePlaceholder")}
                data-testid="enroll-student-input"
                className="border-border text-text-strong mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="cta"
            disabled={isPending}
            data-testid="enroll-submit-button"
          >
            {isPending ? t("enrolling") : t("enrollButton")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
