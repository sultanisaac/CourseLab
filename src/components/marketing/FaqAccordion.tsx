import { ChevronDown } from "lucide-react";
import type { Locale } from "@/i18n/routing";
import type { FaqItem } from "@/lib/schemas/cms";
import { getLocalizedText } from "@/lib/schemas/common";

interface FaqAccordionProps {
  items: FaqItem[];
  locale: Locale;
}

export function FaqAccordion({ items, locale }: FaqAccordionProps) {
  return (
    <div className="divide-border border-border divide-y rounded-xl border bg-white">
      {items.map((item) => (
        <details key={item.id} className="group p-5">
          <summary className="font-heading text-text-strong hover:text-brand-primary flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold transition-colors [&::-webkit-details-marker]:hidden">
            <span>{getLocalizedText(item.question, locale)}</span>
            <ChevronDown
              className="text-brand-primary h-5 w-5 shrink-0 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <p className="text-text-body mt-3 pr-8 text-sm leading-relaxed">
            {getLocalizedText(item.answer, locale)}
          </p>
        </details>
      ))}
    </div>
  );
}
