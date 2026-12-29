"use client";

import { useState, useTransition } from "react";
import { Download, ShieldAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/routing";
import { requestAccountDeletionAction } from "@/server/actions/portal";

export function PrivacyControls() {
  const locale = useLocale() as Locale;
  const t = useTranslations("Portals.privacy");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleDeleteRequest() {
    setStatusMsg(null);
    startTransition(async () => {
      const res = await requestAccountDeletionAction({ locale });
      if (!res.ok) {
        setStatusMsg(res.error.message);
        return;
      }
      setStatusMsg(t("deleteConfirmPrompt", { id: res.data.requestId }));
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-heading text-brand-primary text-lg font-bold">{t("title")}</h2>
        <p className="text-text-body mt-1 text-sm">{t("description")}</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button variant="outline" size="sm" asChild data-testid="uupdp-export-button">
          <a href="/api/account/export" download>
            <Download className="h-4 w-4" aria-hidden="true" />
            {t("exportButton")}
          </a>
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isPending}
          onClick={handleDeleteRequest}
          data-testid="uupdp-delete-button"
          className="text-brand-secondary hover:bg-brand-secondary/10 hover:text-brand-secondary-dark"
        >
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          {t("deleteButton")}
        </Button>
      </div>

      {statusMsg && (
        <p
          role="status"
          data-testid="uupdp-status"
          className="border-border bg-surface-tint text-text-strong rounded-lg border px-3.5 py-2.5 text-sm font-medium"
        >
          {statusMsg}
        </p>
      )}
    </div>
  );
}
