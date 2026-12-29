import { BookMarked, BookOpen, Globe2, GraduationCap, Languages, Target } from "lucide-react";
import { cn } from "@/lib/utils";

export type FlagCode =
  "id" | "gb" | "cn" | "jp" | "de" | "kr" | "es" | "fr" | "nl" | "it" | "sa" | "us";

export type ProgramIconSize = "xs" | "sm" | "md" | "lg";

const FLAG_SIZE_CLASSES: Record<ProgramIconSize, string> = {
  xs: "h-3.5 w-5 rounded-[2px]",
  sm: "h-4 w-6 rounded-[3px]",
  md: "h-6 w-9 rounded-[4px]",
  lg: "h-9 w-13 rounded-md",
};

const BIMBEL_BOX_CLASSES: Record<ProgramIconSize, string> = {
  xs: "h-5 w-5 rounded",
  sm: "h-6 w-6 rounded-md",
  md: "h-9 w-9 rounded-lg",
  lg: "h-12 w-12 rounded-xl",
};

const BIMBEL_ICON_CLASSES: Record<ProgramIconSize, string> = {
  xs: "h-3 w-3",
  sm: "h-3.5 w-3.5",
  md: "h-5 w-5",
  lg: "h-6 w-6",
};

export const PROGRAM_ICON_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "cn", label: "China / Mandarin (CN)" },
  { value: "jp", label: "Japan / Japanese (JP)" },
  { value: "de", label: "Germany / German (DE)" },
  { value: "gb", label: "United Kingdom / English (GB)" },
  { value: "id", label: "Indonesia / BIPA (ID)" },
  { value: "kr", label: "South Korea / Korean (KR)" },
  { value: "es", label: "Spain / Spanish (ES)" },
  { value: "fr", label: "France / French (FR)" },
  { value: "nl", label: "Netherlands / Dutch (NL)" },
  { value: "it", label: "Italy / Italian (IT)" },
  { value: "sa", label: "Arabic (SA)" },
  { value: "us", label: "United States (US)" },
  { value: "sd", label: "Bimbel Primary / SD Icon" },
  { value: "smp", label: "Bimbel Junior High / SMP Icon" },
  { value: "sma", label: "Bimbel Senior High / SMA Icon" },
  { value: "utbk", label: "Exam Prep / Target Icon" },
  { value: "intl", label: "International / Globe Icon" },
];

const FLAG_LOOKUP: Record<string, FlagCode> = {
  id: "id",
  indonesian: "id",
  bipa: "id",
  "🇮🇩": "id",
  gb: "gb",
  en: "gb",
  english: "gb",
  "🇬🇧": "gb",
  cn: "cn",
  zh: "cn",
  mandarin: "cn",
  chinese: "cn",
  "🇨🇳": "cn",
  jp: "jp",
  ja: "jp",
  japanese: "jp",
  "🇯🇵": "jp",
  de: "de",
  german: "de",
  "🇩🇪": "de",
  kr: "kr",
  ko: "kr",
  korean: "kr",
  "🇰🇷": "kr",
  es: "es",
  spanish: "es",
  "🇪🇸": "es",
  fr: "fr",
  french: "fr",
  "🇫🇷": "fr",
  nl: "nl",
  dutch: "nl",
  "🇳🇱": "nl",
  it: "it",
  italian: "it",
  "🇮🇹": "it",
  sa: "sa",
  ar: "sa",
  arabic: "sa",
  "🇸🇦": "sa",
  us: "us",
  "🇺🇸": "us",
};

export function resolveFlagCode(value?: string | null, slug?: string | null): FlagCode | null {
  const candidates = [value, slug];
  for (const raw of candidates) {
    if (!raw) continue;
    const key = raw.trim().toLowerCase();
    const matched = FLAG_LOOKUP[key] ?? FLAG_LOOKUP[raw.trim()];
    if (matched) return matched;
  }
  return null;
}

interface CountryFlagProps {
  code: FlagCode;
  size?: ProgramIconSize;
  className?: string;
}

export function CountryFlag({ code, size = "sm", className }: CountryFlagProps) {
  const baseClass = cn(
    "inline-block shrink-0 overflow-hidden align-middle shadow-2xs ring-1 ring-black/15",
    FLAG_SIZE_CLASSES[size],
    className,
  );

  switch (code) {
    case "id":
      return (
        <svg viewBox="0 0 36 24" className={baseClass} aria-hidden="true">
          <rect width="36" height="12" fill="#CE1126" />
          <rect y="12" width="36" height="12" fill="#FFFFFF" />
        </svg>
      );

    case "gb":
      return (
        <svg viewBox="0 0 36 24" className={baseClass} aria-hidden="true">
          <rect width="36" height="24" fill="#012169" />
          <path d="M0 0 L36 24 M36 0 L0 24" stroke="#FFFFFF" strokeWidth="4.8" />
          <path d="M0 0 L36 24 M36 0 L0 24" stroke="#C8102E" strokeWidth="2.4" />
          <path d="M18 0 V24 M0 12 H36" stroke="#FFFFFF" strokeWidth="7" />
          <path d="M18 0 V24 M0 12 H36" stroke="#C8102E" strokeWidth="4" />
        </svg>
      );

    case "cn":
      return (
        <svg viewBox="0 0 36 24" className={baseClass} aria-hidden="true">
          <rect width="36" height="24" fill="#DE2910" />
          <polygon
            points="7,3.4 8.05,6.65 11.45,6.65 8.7,8.65 9.75,11.9 7,9.9 4.25,11.9 5.3,8.65 2.55,6.65 5.95,6.65"
            fill="#FFDE00"
          />
          <circle cx="13.5" cy="4.2" r="1.15" fill="#FFDE00" />
          <circle cx="15.5" cy="6.7" r="1.15" fill="#FFDE00" />
          <circle cx="15.5" cy="10.0" r="1.15" fill="#FFDE00" />
          <circle cx="13.5" cy="12.5" r="1.15" fill="#FFDE00" />
        </svg>
      );

    case "jp":
      return (
        <svg viewBox="0 0 36 24" className={baseClass} aria-hidden="true">
          <rect width="36" height="24" fill="#FFFFFF" />
          <circle cx="18" cy="12" r="6.8" fill="#BC002D" />
        </svg>
      );

    case "de":
      return (
        <svg viewBox="0 0 36 24" className={baseClass} aria-hidden="true">
          <rect width="36" height="8" fill="#111111" />
          <rect y="8" width="36" height="8" fill="#DD0000" />
          <rect y="16" width="36" height="8" fill="#FFCE00" />
        </svg>
      );

    case "kr":
      return (
        <svg viewBox="0 0 36 24" className={baseClass} aria-hidden="true">
          <rect width="36" height="24" fill="#FFFFFF" />
          <g transform="translate(18 12) rotate(-25)">
            <path d="M-5.5 0 A5.5 5.5 0 0 1 5.5 0 Z" fill="#CD2E3A" />
            <path d="M-5.5 0 A5.5 5.5 0 0 0 5.5 0 Z" fill="#0047A0" />
            <circle cx="-2.75" cy="0" r="2.75" fill="#CD2E3A" />
            <circle cx="2.75" cy="0" r="2.75" fill="#0047A0" />
          </g>
          <g stroke="#111111" strokeWidth="1.2" strokeLinecap="butt">
            <line x1="5.2" y1="7.2" x2="9.2" y2="4.2" />
            <line x1="6.4" y1="8.8" x2="10.4" y2="5.8" />
            <line x1="7.6" y1="10.4" x2="11.6" y2="7.4" />

            <line x1="26.8" y1="4.2" x2="30.8" y2="7.2" />
            <line x1="25.6" y1="5.8" x2="29.6" y2="8.8" />
            <line x1="24.4" y1="7.4" x2="28.4" y2="10.4" />

            <line x1="5.2" y1="16.8" x2="9.2" y2="19.8" />
            <line x1="6.4" y1="15.2" x2="10.4" y2="18.2" />
            <line x1="7.6" y1="13.6" x2="11.6" y2="16.6" />

            <line x1="26.8" y1="19.8" x2="30.8" y2="16.8" />
            <line x1="25.6" y1="18.2" x2="29.6" y2="15.2" />
            <line x1="24.4" y1="16.6" x2="28.4" y2="13.6" />
          </g>
        </svg>
      );

    case "es":
      return (
        <svg viewBox="0 0 36 24" className={baseClass} aria-hidden="true">
          <rect width="36" height="6" fill="#AA151B" />
          <rect y="6" width="36" height="12" fill="#F1BF00" />
          <rect y="18" width="36" height="6" fill="#AA151B" />
          <rect x="8.5" y="9" width="4.4" height="6" rx="1.2" fill="#AA151B" />
          <rect x="9.6" y="10" width="2.2" height="4" fill="#F1BF00" />
        </svg>
      );

    case "fr":
      return (
        <svg viewBox="0 0 36 24" className={baseClass} aria-hidden="true">
          <rect width="12" height="24" fill="#0055A4" />
          <rect x="12" width="12" height="24" fill="#FFFFFF" />
          <rect x="24" width="12" height="24" fill="#EF4135" />
        </svg>
      );

    case "nl":
      return (
        <svg viewBox="0 0 36 24" className={baseClass} aria-hidden="true">
          <rect width="36" height="8" fill="#AE1C28" />
          <rect y="8" width="36" height="8" fill="#FFFFFF" />
          <rect y="16" width="36" height="8" fill="#21468B" />
        </svg>
      );

    case "it":
      return (
        <svg viewBox="0 0 36 24" className={baseClass} aria-hidden="true">
          <rect width="12" height="24" fill="#009246" />
          <rect x="12" width="12" height="24" fill="#FFFFFF" />
          <rect x="24" width="12" height="24" fill="#CE2B37" />
        </svg>
      );

    case "sa":
      return (
        <svg viewBox="0 0 36 24" className={baseClass} aria-hidden="true">
          <rect width="36" height="24" fill="#006C35" />
          <rect x="8" y="8.5" width="20" height="2.4" rx="1.2" fill="#FFFFFF" />
          <rect x="10" y="14.2" width="16" height="1.5" rx="0.75" fill="#FFFFFF" />
        </svg>
      );

    case "us":
      return (
        <svg viewBox="0 0 36 24" className={baseClass} aria-hidden="true">
          <rect width="36" height="24" fill="#FFFFFF" />
          <rect y="0" width="36" height="3.4" fill="#B22234" />
          <rect y="6.8" width="36" height="3.4" fill="#B22234" />
          <rect y="13.6" width="36" height="3.4" fill="#B22234" />
          <rect y="20.4" width="36" height="3.6" fill="#B22234" />
          <rect width="15" height="12.8" fill="#3C3B6E" />
        </svg>
      );
  }
}

interface ProgramIconProps {
  slug: string;
  category?: "language" | "bimbel";
  flagEmoji?: string;
  size?: ProgramIconSize;
  tone?: "light" | "dark";
  className?: string;
}

export function ProgramIcon({
  slug,
  category,
  flagEmoji,
  size = "md",
  tone = "light",
  className,
}: ProgramIconProps) {
  const flagCode = resolveFlagCode(flagEmoji, slug);
  if (flagCode) {
    return <CountryFlag code={flagCode} size={size} className={className} />;
  }

  const key = (flagEmoji || slug).trim().toLowerCase();
  const iconCls = BIMBEL_ICON_CLASSES[size];
  const boxCls = cn(
    "inline-flex shrink-0 items-center justify-center",
    BIMBEL_BOX_CLASSES[size],
    tone === "dark"
      ? "border border-white/25 bg-white/15 text-white"
      : "border border-brand-primary/15 bg-surface-tint text-brand-primary",
    className,
  );

  let icon = <BookOpen className={iconCls} aria-hidden="true" />;
  if (category === "language") {
    icon = <Languages className={iconCls} aria-hidden="true" />;
  } else if (key.includes("utbk") || key === "🎯") {
    icon = <Target className={iconCls} aria-hidden="true" />;
  } else if (key.includes("intl") || key.includes("international") || key === "🌐") {
    icon = <Globe2 className={iconCls} aria-hidden="true" />;
  } else if (key.includes("sma") || key === "📙") {
    icon = <GraduationCap className={iconCls} aria-hidden="true" />;
  } else if (key.includes("smp") || key === "📗") {
    icon = <BookMarked className={iconCls} aria-hidden="true" />;
  }

  return (
    <span className={boxCls} aria-hidden="true">
      {icon}
    </span>
  );
}
