import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export default function LocaleNotFound() {
  const t = useTranslations("NotFound");

  return (
    <section className="mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6">
      <p className="font-heading text-brand-primary text-6xl font-bold">{t("code")}</p>
      <h1 className="font-heading text-text-strong mt-4 text-3xl font-bold sm:text-4xl">
        {t("title")}
      </h1>
      <p className="text-muted-foreground mt-3 text-base">{t("description")}</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button asChild>
          <Link href="/">{t("backHome")}</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/program">{t("browsePrograms")}</Link>
        </Button>
      </div>
    </section>
  );
}
