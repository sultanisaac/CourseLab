"use client";

import { MessageCircle } from "lucide-react";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

interface WhatsAppButtonClientProps {
  href: string;
  buttonLabel: string;
  tooltip: string;
}

export function WhatsAppButtonClient({ href, buttonLabel, tooltip }: WhatsAppButtonClientProps) {
  const pathname = usePathname();
  const isPortalRoute =
    pathname.startsWith("/portal") ||
    pathname.startsWith("/tutor") ||
    pathname.startsWith("/admin");

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={buttonLabel}
      title={tooltip}
      data-testid="whatsapp-button"
      className={cn(
        "fixed right-5 z-40 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#15803D] px-4 py-3 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#166534] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]",
        isPortalRoute ? "bottom-20 md:bottom-5" : "bottom-5",
      )}
    >
      <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline">{buttonLabel}</span>
    </a>
  );
}
