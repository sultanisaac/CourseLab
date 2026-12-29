import { cn } from "@/lib/utils";

interface LogoProps {
  inverted?: boolean;
  className?: string;
}

/**
 * Placeholder CourseLab brand logo mark, easy to replace with the final SVG/brand asset later.
 */
export function Logo({ inverted = false, className }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        width="36"
        height="36"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="9" fill={inverted ? "#FFFFFF" : "#003A84"} />
        <path
          d="M11 13.5C11 12.1193 12.1193 11 13.5 11H22.5C23.8807 11 25 12.1193 25 13.5V15H15V21H25V22.5C25 23.8807 23.8807 25 22.5 25H13.5C12.1193 25 11 23.8807 11 22.5V13.5Z"
          fill={inverted ? "#003A84" : "#FFFFFF"}
        />
        <circle cx="24" cy="18" r="3" fill="#E72E3C" />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-heading text-xl font-bold tracking-tight",
            inverted ? "text-white" : "text-brand-primary",
          )}
        >
          Course<span className="text-brand-secondary">Lab</span>
        </span>
      </span>
    </span>
  );
}
