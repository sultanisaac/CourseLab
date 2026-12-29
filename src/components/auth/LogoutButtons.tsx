"use client";

import { useTransition } from "react";
import { LogOut } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { Locale } from "@/i18n/routing";
import { logoutAction, logoutAllDevicesAction } from "@/server/actions/auth";

export function LogoutButtons() {
  const locale = useLocale() as Locale;
  const tCommon = useTranslations("Common");
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-wrap gap-3">
      <Button
        type="button"
        variant="outline"
        disabled={isPending}
        data-testid="logout-button"
        onClick={() => startTransition(() => logoutAction(locale))}
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        {tCommon("logout")}
      </Button>

      <Button
        type="button"
        variant="ghost"
        disabled={isPending}
        data-testid="logout-all-button"
        onClick={() => startTransition(() => logoutAllDevicesAction(locale))}
      >
        {tCommon("logoutAll")}
      </Button>
    </div>
  );
}
