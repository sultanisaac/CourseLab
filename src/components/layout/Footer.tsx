import { getTranslations } from "next-intl/server";
import { Clock, MapPin } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Logo } from "./Logo";

export async function Footer() {
  const tFooter = await getTranslations("Footer");
  const tNav = await getTranslations("Nav");
  const year = new Date().getFullYear();

  return (
    <footer className="border-brand-primary bg-brand-primary-dark border-t text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center">
              <Logo inverted />
            </Link>
            <p className="text-sm leading-relaxed text-white/80">{tFooter("description")}</p>
          </div>

          <div>
            <h2 className="font-heading text-base font-semibold text-white">
              {tFooter("programsHeading")}
            </h2>
            <ul className="mt-4 space-y-2 text-sm text-white/80">
              <li>
                <Link href="/program" className="hover:text-white hover:underline">
                  {tNav("programs")}
                </Link>
              </li>
              <li>
                <Link
                  href={{
                    pathname: "/program/bahasa/[language]",
                    params: { language: "mandarin" },
                  }}
                  className="hover:text-white hover:underline"
                >
                  Mandarin (HSK)
                </Link>
              </li>
              <li>
                <Link
                  href={{
                    pathname: "/program/bahasa/[language]",
                    params: { language: "japanese" },
                  }}
                  className="hover:text-white hover:underline"
                >
                  Japanese (JLPT)
                </Link>
              </li>
              <li>
                <Link
                  href={{ pathname: "/program/bahasa/[language]", params: { language: "english" } }}
                  className="hover:text-white hover:underline"
                >
                  English (IELTS / TOEFL)
                </Link>
              </li>
              <li>
                <Link
                  href={{ pathname: "/program/bimbel/[level]", params: { level: "utbk-snbt" } }}
                  className="hover:text-white hover:underline"
                >
                  UTBK-SNBT Prep
                </Link>
              </li>
              <li>
                <Link href="/jadwal" className="hover:text-white hover:underline">
                  {tNav("schedule")}
                </Link>
              </li>
              <li>
                <Link href="/tes-penempatan" className="hover:text-white hover:underline">
                  {tFooter("placementTest")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-heading text-base font-semibold text-white">
              {tFooter("companyHeading")}
            </h2>
            <ul className="mt-4 space-y-2 text-sm text-white/80">
              <li>
                <Link href="/tentang-kami" className="hover:text-white hover:underline">
                  {tNav("about")}
                </Link>
              </li>
              <li>
                <Link href="/pengajar" className="hover:text-white hover:underline">
                  {tNav("tutors")}
                </Link>
              </li>
              <li>
                <Link href="/cabang" className="hover:text-white hover:underline">
                  {tNav("branches")}
                </Link>
              </li>
              <li>
                <Link href="/testimoni" className="hover:text-white hover:underline">
                  {tNav("testimonials")}
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-white hover:underline">
                  {tNav("blog")}
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-white hover:underline">
                  {tNav("faq")}
                </Link>
              </li>
              <li>
                <Link href="/kontak" className="hover:text-white hover:underline">
                  {tNav("contact")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-heading text-base font-semibold text-white">
              {tFooter("contactHeading")}
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-white/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-white/75" aria-hidden="true" />
                <span>{tFooter("addressPlaceholder")}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-white/75" aria-hidden="true" />
                <span>{tFooter("hoursPlaceholder")}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-white/80 sm:flex-row">
          <p>{tFooter("copyright", { year })}</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/kebijakan-privasi" className="hover:text-white hover:underline">
              {tFooter("privacyPolicy")}
            </Link>
            <Link href="/syarat-ketentuan" className="hover:text-white hover:underline">
              {tFooter("terms")}
            </Link>
            <Link href="/kebijakan-refund" className="hover:text-white hover:underline">
              {tFooter("refundPolicy")}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
