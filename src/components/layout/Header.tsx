import { Suspense } from "react";
import { UserCircle2 } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { getCurrentUser, getHomePathForRole } from "@/server/auth/session";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";
import { MobileNav } from "./MobileNav";

export async function Header() {
  const [tNav, tCommon, currentUser] = await Promise.all([
    getTranslations("Nav"),
    getTranslations("Common"),
    getCurrentUser(),
  ]);

  const portalHref = currentUser ? getHomePathForRole(currentUser.role) : "/portal";

  return (
    <header className="border-border sticky top-0 z-40 border-b bg-white/95 backdrop-blur">
      <a
        href="#main-content"
        className="focus:bg-brand-primary sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {tCommon("skipToContent")}
      </a>

      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            aria-label={tCommon("brandName")}
            className="focus-visible:outline-ring inline-flex min-h-11 items-center rounded-lg focus-visible:outline-2"
          >
            <Logo />
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
            <Link
              href="/program"
              className="text-text-body hover:bg-surface-tint hover:text-brand-primary inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors"
            >
              {tNav("programs")}
            </Link>
            <Link
              href="/jadwal"
              className="text-text-body hover:bg-surface-tint hover:text-brand-primary inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors"
            >
              {tNav("schedule")}
            </Link>
            <Link
              href="/harga"
              className="text-text-body hover:bg-surface-tint hover:text-brand-primary inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors"
            >
              {tNav("pricing")}
            </Link>
            <Link
              href="/pengajar"
              className="text-text-body hover:bg-surface-tint hover:text-brand-primary inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors"
            >
              {tNav("tutors")}
            </Link>
            <Link
              href="/cabang"
              className="text-text-body hover:bg-surface-tint hover:text-brand-primary inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors"
            >
              {tNav("branches")}
            </Link>
            <Link
              href="/blog"
              className="text-text-body hover:bg-surface-tint hover:text-brand-primary inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors"
            >
              {tNav("blog")}
            </Link>
          </nav>
        </div>

        <div className="hidden items-center gap-2.5 lg:flex">
          <Suspense
            fallback={<div className="bg-surface-muted h-11 w-28 rounded-lg" aria-hidden="true" />}
          >
            <LanguageSwitcher />
          </Suspense>

          {currentUser ? (
            <Button
              variant="outline"
              size="sm"
              asChild
              data-testid="header-portal-link"
              className="shrink-0 whitespace-nowrap"
            >
              <Link href={portalHref}>
                <UserCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                {currentUser.name}
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" asChild className="shrink-0 whitespace-nowrap">
              <Link href="/masuk">{tCommon("login")}</Link>
            </Button>
          )}

          <Button variant="cta" size="sm" asChild className="shrink-0 whitespace-nowrap">
            <Link href="/trial">{tCommon("bookFreeTrial")}</Link>
          </Button>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <Suspense fallback={null}>
            <LanguageSwitcher />
          </Suspense>
          <MobileNav isAuthenticated={Boolean(currentUser)} portalHref={portalHref} />
        </div>
      </div>
    </header>
  );
}
