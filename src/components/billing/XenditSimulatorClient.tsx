"use client";

import { useState, useTransition } from "react";
import { Building2, QrCode, XCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { simulateXenditPaymentAction } from "@/server/actions/billing";

interface XenditSimulatorClientProps {
  invoiceId: string;
}

export function XenditSimulatorClient({ invoiceId }: XenditSimulatorClientProps) {
  const t = useTranslations("Billing.simulator");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function trigger(outcome: "QRIS" | "VA_BCA" | "EXPIRED") {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await simulateXenditPaymentAction({ invoiceId, outcome });
      if (!res.ok) {
        setErrorMsg(res.error.message);
        return;
      }
      window.location.assign(res.data.redirectUrl);
    });
  }

  return (
    <div className="space-y-3">
      {errorMsg && (
        <div
          role="alert"
          className="border-brand-secondary/30 bg-brand-secondary/10 text-brand-secondary-dark rounded-lg border px-4 py-3 text-sm"
        >
          {errorMsg}
        </div>
      )}

      <Button
        type="button"
        variant="cta"
        disabled={isPending}
        onClick={() => trigger("QRIS")}
        data-testid="sim-pay-qris"
        className="w-full"
      >
        <QrCode className="h-4 w-4" aria-hidden="true" />
        {isPending ? t("processing") : t("payQrisButton")}
      </Button>

      <Button
        type="button"
        disabled={isPending}
        onClick={() => trigger("VA_BCA")}
        data-testid="sim-pay-va"
        className="w-full"
      >
        <Building2 className="h-4 w-4" aria-hidden="true" />
        {isPending ? t("processing") : t("payVaBcaButton")}
      </Button>

      <Button
        type="button"
        variant="outline"
        disabled={isPending}
        onClick={() => trigger("EXPIRED")}
        data-testid="sim-expire"
        className="w-full"
      >
        <XCircle className="h-4 w-4" aria-hidden="true" />
        {t("expireButton")}
      </Button>
    </div>
  );
}
