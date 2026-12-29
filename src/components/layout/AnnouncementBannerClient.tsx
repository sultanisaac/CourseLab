"use client";

import { useState } from "react";
import { Megaphone, X } from "lucide-react";
import { Link } from "@/i18n/navigation";

interface AnnouncementBannerClientProps {
  id: string;
  title: string;
  ctaLabel: string;
}

export function AnnouncementBannerClient({ id, title, ctaLabel }: AnnouncementBannerClientProps) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div
      data-testid="announcement-banner"
      data-announcement-id={id}
      className="border-brand-primary/15 bg-brand-primary border-b text-white"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6 sm:text-sm lg:px-8">
        <div className="flex min-w-0 items-center gap-2">
          <Megaphone className="h-4 w-4 shrink-0 text-white/90" aria-hidden="true" />
          <p className="truncate font-medium">{title}</p>
          <Link
            href="/trial"
            className="hidden shrink-0 rounded-md bg-white/15 px-2.5 py-0.5 text-xs font-bold text-white underline-offset-2 hover:bg-white/25 sm:inline-block"
          >
            {ctaLabel}
          </Link>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss announcement"
          className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-white/80 hover:bg-white/15 hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
