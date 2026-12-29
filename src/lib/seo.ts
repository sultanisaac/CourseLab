import type { Metadata } from "next";
import type { Locale } from "@/i18n/routing";
import type { Branch, Program } from "@/lib/schemas/catalog";
import type { FaqItem, Testimonial } from "@/lib/schemas/cms";
import { getLocalizedText } from "@/lib/schemas/common";

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

interface BuildPageMetadataOptions {
  locale: Locale;
  title: string;
  description: string;
  /** Path without locale prefix for Indonesian (e.g. "/jadwal") */
  pathId: string;
  /** Path without locale prefix for English (e.g. "/schedule") */
  pathEn: string;
}

export function buildPageMetadata({
  locale,
  title,
  description,
  pathId,
  pathEn,
}: BuildPageMetadataOptions): Metadata {
  const idUrl = pathId === "/" ? "/id" : `/id${pathId}`;
  const enUrl = pathEn === "/" ? "/en" : `/en${pathEn}`;
  const canonical = locale === "id" ? idUrl : enUrl;

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: {
        id: idUrl,
        en: enUrl,
        "x-default": idUrl,
      },
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "CourseLab",
      locale: locale === "id" ? "id_ID" : "en_US",
      type: "website",
    },
  };
}

export function buildOrganizationJsonLd(locale: Locale) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: "CourseLab",
    url: `${siteUrl}/${locale}`,
    description:
      locale === "id"
        ? "Bimbingan belajar akademik dan kursus 7 bahasa asing di Jakarta."
        : "Jakarta-based academic tutoring and 7 foreign language courses.",
    areaServed: {
      "@type": "City",
      name: "Jakarta",
    },
  };
}

export function buildCourseJsonLd(program: Program, locale: Locale, path: string) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: getLocalizedText(program.name, locale),
    description: getLocalizedText(program.description, locale),
    url: `${siteUrl}/${locale}${path}`,
    provider: {
      "@type": "EducationalOrganization",
      name: "CourseLab",
      sameAs: siteUrl,
    },
    inLanguage: locale === "id" ? "id-ID" : "en-US",
  };
}

export function buildLocalBusinessJsonLd(branch: Branch, locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: `CourseLab ${getLocalizedText(branch.name, locale)}`,
    telephone: branch.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: branch.address,
      addressLocality: branch.city,
      addressRegion: "DKI Jakarta",
      addressCountry: "ID",
    },
    hasMap: branch.mapsUrl,
  };
}

export function buildFaqJsonLd(items: FaqItem[], locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: getLocalizedText(item.question, locale),
      acceptedAnswer: {
        "@type": "Answer",
        text: getLocalizedText(item.answer, locale),
      },
    })),
  };
}

export function buildReviewsJsonLd(testimonials: Testimonial[], locale: Locale) {
  const count = testimonials.length;
  const average =
    count > 0 ? Number((testimonials.reduce((sum, t) => sum + t.rating, 0) / count).toFixed(1)) : 5;

  return {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: "CourseLab",
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: average,
      reviewCount: count,
      bestRating: 5,
      worstRating: 1,
    },
    review: testimonials.map((item) => ({
      "@type": "Review",
      author: {
        "@type": "Person",
        name: item.authorName,
      },
      reviewRating: {
        "@type": "Rating",
        ratingValue: item.rating,
        bestRating: 5,
      },
      reviewBody: getLocalizedText(item.quote, locale),
    })),
  };
}

export function buildBreadcrumbJsonLd(
  crumbs: Array<{ name: string; path: string }>,
  locale: Locale,
) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: `${siteUrl}/${locale}${crumb.path === "/" ? "" : crumb.path}`,
    })),
  };
}
