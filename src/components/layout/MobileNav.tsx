"use client";

import { Suspense, useState } from "react";
import { Menu } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Logo } from "./Logo";

interface MobileNavProps {
  isAuthenticated?: boolean;
  portalHref?: "/portal" | "/tutor" | "/admin";
}

export function MobileNav({ isAuthenticated = false, portalHref = "/portal" }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const tNav = useTranslations("Nav");
  const tCommon = useTranslations("Common");

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          aria-label={tCommon("openMenu")}
          className="lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent closeLabel={tCommon("closeMenu")} className="overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            <Logo />
          </SheetTitle>
          <SheetDescription>{tCommon("brandTagline")}</SheetDescription>
        </SheetHeader>

        <div className="mt-2">
          <Suspense fallback={null}>
            <LanguageSwitcher className="w-full justify-between" />
          </Suspense>
        </div>

        <nav aria-label="Mobile navigation" className="mt-3 flex flex-col gap-0.5">
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className="text-text-body hover:bg-surface-tint hover:text-brand-primary flex min-h-11 items-center rounded-lg px-3 text-base font-medium"
          >
            {tNav("home")}
          </Link>
          <Link
            href="/program"
            onClick={() => setOpen(false)}
            className="text-text-body hover:bg-surface-tint hover:text-brand-primary flex min-h-11 items-center rounded-lg px-3 text-base font-medium"
          >
            {tNav("programs")}
          </Link>
          <Link
            href="/jadwal"
            onClick={() => setOpen(false)}
            className="text-text-body hover:bg-surface-tint hover:text-brand-primary flex min-h-11 items-center rounded-lg px-3 text-base font-medium"
          >
            {tNav("schedule")}
          </Link>
          <Link
            href="/harga"
            onClick={() => setOpen(false)}
            className="text-text-body hover:bg-surface-tint hover:text-brand-primary flex min-h-11 items-center rounded-lg px-3 text-base font-medium"
          >
            {tNav("pricing")}
          </Link>
          <Link
            href="/pengajar"
            onClick={() => setOpen(false)}
            className="text-text-body hover:bg-surface-tint hover:text-brand-primary flex min-h-11 items-center rounded-lg px-3 text-base font-medium"
          >
            {tNav("tutors")}
          </Link>
          <Link
            href="/cabang"
            onClick={() => setOpen(false)}
            className="text-text-body hover:bg-surface-tint hover:text-brand-primary flex min-h-11 items-center rounded-lg px-3 text-base font-medium"
          >
            {tNav("branches")}
          </Link>
          <Link
            href="/testimoni"
            onClick={() => setOpen(false)}
            className="text-text-body hover:bg-surface-tint hover:text-brand-primary flex min-h-11 items-center rounded-lg px-3 text-base font-medium"
          >
            {tNav("testimonials")}
          </Link>
          <Link
            href="/blog"
            onClick={() => setOpen(false)}
            className="text-text-body hover:bg-surface-tint hover:text-brand-primary flex min-h-11 items-center rounded-lg px-3 text-base font-medium"
          >
            {tNav("blog")}
          </Link>
          <Link
            href="/faq"
            onClick={() => setOpen(false)}
            className="text-text-body hover:bg-surface-tint hover:text-brand-primary flex min-h-11 items-center rounded-lg px-3 text-base font-medium"
          >
            {tNav("faq")}
          </Link>
          <Link
            href="/kontak"
            onClick={() => setOpen(false)}
            className="text-text-body hover:bg-surface-tint hover:text-brand-primary flex min-h-11 items-center rounded-lg px-3 text-base font-medium"
          >
            {tNav("contact")}
          </Link>
          <Link
            href="/portal"
            onClick={() => setOpen(false)}
            className="text-text-body hover:bg-surface-tint hover:text-brand-primary flex min-h-11 items-center rounded-lg px-3 text-base font-medium"
          >
            {tNav("portal")}
          </Link>
        </nav>

        <div className="border-border mt-auto flex flex-col gap-2.5 border-t pt-4">
          {isAuthenticated ? (
            <Button variant="outline" asChild className="w-full">
              <Link href={portalHref} onClick={() => setOpen(false)}>
                {tCommon("portal")}
              </Link>
            </Button>
          ) : (
            <Button variant="outline" asChild className="w-full">
              <Link href="/masuk" onClick={() => setOpen(false)}>
                {tCommon("login")}
              </Link>
            </Button>
          )}
          <Button variant="cta" asChild className="w-full">
            <Link href="/trial" onClick={() => setOpen(false)}>
              {tCommon("bookFreeTrial")}
            </Link>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
