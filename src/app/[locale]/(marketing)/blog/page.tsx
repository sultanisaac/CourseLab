import type { Metadata } from "next";
import { Clock } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatJakartaDate } from "@/lib/format";
import { getLocalizedText } from "@/lib/schemas/common";
import { buildPageMetadata } from "@/lib/seo";
import { getAllBlogPosts } from "@/server/repositories";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "Pages.blog" });
  return buildPageMetadata({
    locale,
    title: t("title"),
    description: t("description"),
    pathId: "/blog",
    pathEn: "/blog",
  });
}

export default async function BlogPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);

  const t = await getTranslations("Pages.blog");
  const posts = await getAllBlogPosts({ publishedOnly: true });

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-heading text-brand-primary text-4xl font-bold">{t("title")}</h1>
        <p className="text-text-body mt-2 text-base">{t("description")}</p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {posts.map((post) => (
          <Card key={post.id} className="flex flex-col justify-between">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="secondary">{t(`categories.${post.category}`)}</Badge>
                <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {t("readingTime", { minutes: post.readingMinutes })}
                </span>
              </div>
              <CardTitle className="mt-3 text-xl">
                <Link
                  href={{ pathname: "/blog/[slug]", params: { slug: post.slug } }}
                  className="hover:text-brand-primary hover:underline"
                >
                  {getLocalizedText(post.title, locale)}
                </Link>
              </CardTitle>
              <CardDescription>{getLocalizedText(post.excerpt, locale)}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-1.5">
              {post.tags.map((tag) => (
                <Badge key={tag} variant="outline">
                  #{tag}
                </Badge>
              ))}
            </CardContent>
            <CardFooter className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground text-xs">
                {post.authorName} • {formatJakartaDate(new Date(post.publishedAt), locale)}
              </span>
              <Button variant="outline" size="sm" asChild>
                <Link href={{ pathname: "/blog/[slug]", params: { slug: post.slug } }}>
                  {t("readMore")}
                </Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
