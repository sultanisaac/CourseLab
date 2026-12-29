import type { Metadata } from "next";
import { ArrowLeft, Clock } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { JsonLd } from "@/components/seo/JsonLd";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatJakartaDate } from "@/lib/format";
import { getLocalizedText } from "@/lib/schemas/common";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { getBlogPostBySlug } from "@/server/repositories";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = (await params) as { locale: Locale; slug: string };
  const post = await getBlogPostBySlug(slug);
  if (!post || !post.published) return {};
  return buildPageMetadata({
    locale,
    title: getLocalizedText(post.title, locale),
    description: getLocalizedText(post.excerpt, locale),
    pathId: `/blog/${post.slug}`,
    pathEn: `/blog/${post.slug}`,
  });
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = (await params) as { locale: Locale; slug: string };
  setRequestLocale(locale);

  const post = await getBlogPostBySlug(slug);
  if (!post || !post.published) {
    notFound();
  }

  const t = await getTranslations("Pages.blog");
  const tCommon = await getTranslations("Common");
  const tNav = await getTranslations("Nav");
  const title = getLocalizedText(post.title, locale);

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <JsonLd
        data={buildBreadcrumbJsonLd(
          [
            { name: tNav("home"), path: "/" },
            { name: tNav("blog"), path: "/blog" },
            { name: title, path: `/blog/${post.slug}` },
          ],
          locale,
        )}
      />

      <Button variant="ghost" size="sm" asChild className="mb-6">
        <Link href="/blog">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("backToBlog")}
        </Link>
      </Button>

      <div className="flex flex-wrap items-center gap-3">
        <Badge variant="secondary">{t(`categories.${post.category}`)}</Badge>
        <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {t("readingTime", { minutes: post.readingMinutes })}
        </span>
        <span className="text-muted-foreground text-xs">
          {formatJakartaDate(new Date(post.publishedAt), locale)}
        </span>
      </div>

      <h1 className="font-heading text-brand-primary mt-4 text-3xl leading-tight font-bold sm:text-4xl">
        {title}
      </h1>
      <p className="text-muted-foreground mt-3 text-sm font-medium">
        {t("publishedBy", { author: post.authorName })}
      </p>
      <p className="text-text-body mt-5 text-lg leading-relaxed">
        {getLocalizedText(post.excerpt, locale)}
      </p>

      <div className="border-border mt-8 space-y-8 border-t pt-8">
        {post.sections.map((section) => (
          <section key={section.heading.en}>
            <h2 className="font-heading text-text-strong text-2xl font-bold">
              {getLocalizedText(section.heading, locale)}
            </h2>
            <p className="text-text-body mt-3 text-base leading-relaxed">
              {getLocalizedText(section.body, locale)}
            </p>
          </section>
        ))}
      </div>

      <div className="border-border mt-10 flex flex-wrap gap-2 border-t pt-6">
        {post.tags.map((tag) => (
          <Badge key={tag} variant="outline">
            #{tag}
          </Badge>
        ))}
      </div>

      <div className="bg-surface-tint mt-10 rounded-xl p-6 text-center">
        <Button variant="cta" asChild>
          <Link href="/trial">{tCommon("bookFreeTrial")}</Link>
        </Button>
      </div>
    </article>
  );
}
