import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";
import { getAllBlogPosts, getAllPrograms, getAllTutors } from "@/server/repositories";

interface StaticPair {
  id: string;
  en: string;
  priority: number;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
}

const STATIC_ROUTES: StaticPair[] = [
  { id: "", en: "", priority: 1.0, changeFrequency: "weekly" },
  { id: "/program", en: "/programs", priority: 0.9, changeFrequency: "weekly" },
  { id: "/jadwal", en: "/schedule", priority: 0.9, changeFrequency: "daily" },
  { id: "/harga", en: "/pricing", priority: 0.9, changeFrequency: "weekly" },
  { id: "/tes-penempatan", en: "/placement-test", priority: 0.9, changeFrequency: "monthly" },
  { id: "/trial", en: "/trial", priority: 0.9, changeFrequency: "weekly" },
  { id: "/pengajar", en: "/tutors", priority: 0.8, changeFrequency: "weekly" },
  { id: "/cabang", en: "/branches", priority: 0.8, changeFrequency: "monthly" },
  { id: "/testimoni", en: "/testimonials", priority: 0.7, changeFrequency: "weekly" },
  { id: "/blog", en: "/blog", priority: 0.8, changeFrequency: "weekly" },
  { id: "/tentang-kami", en: "/about", priority: 0.7, changeFrequency: "monthly" },
  { id: "/faq", en: "/faq", priority: 0.7, changeFrequency: "monthly" },
  { id: "/kontak", en: "/contact", priority: 0.7, changeFrequency: "monthly" },
  { id: "/kebijakan-privasi", en: "/privacy-policy", priority: 0.3, changeFrequency: "yearly" },
  {
    id: "/syarat-ketentuan",
    en: "/terms-and-conditions",
    priority: 0.3,
    changeFrequency: "yearly",
  },
  { id: "/kebijakan-refund", en: "/refund-policy", priority: 0.3, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  function pushBilingualPair(
    pathId: string,
    pathEn: string,
    priority: number,
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"],
    lastModified: Date = now,
  ) {
    const idUrl = `${siteUrl}/id${pathId}`;
    const enUrl = `${siteUrl}/en${pathEn}`;
    const alternates = {
      languages: {
        id: idUrl,
        en: enUrl,
      },
    };

    entries.push(
      { url: idUrl, lastModified, changeFrequency, priority, alternates },
      { url: enUrl, lastModified, changeFrequency, priority, alternates },
    );
  }

  for (const route of STATIC_ROUTES) {
    pushBilingualPair(route.id, route.en, route.priority, route.changeFrequency);
  }

  const [programs, tutors, posts] = await Promise.all([
    getAllPrograms({ activeOnly: true }),
    getAllTutors({ activeOnly: true }),
    getAllBlogPosts({ publishedOnly: true }),
  ]);

  for (const program of programs) {
    if (program.category === "language") {
      pushBilingualPair(
        `/program/bahasa/${program.slug}`,
        `/programs/languages/${program.slug}`,
        0.85,
        "weekly",
      );
    } else {
      pushBilingualPair(
        `/program/bimbel/${program.slug}`,
        `/programs/tutoring/${program.slug}`,
        0.85,
        "weekly",
      );
    }
  }

  for (const tutor of tutors) {
    pushBilingualPair(`/pengajar/${tutor.slug}`, `/tutors/${tutor.slug}`, 0.7, "monthly");
  }

  for (const post of posts) {
    pushBilingualPair(
      `/blog/${post.slug}`,
      `/blog/${post.slug}`,
      0.7,
      "monthly",
      new Date(post.publishedAt),
    );
  }

  return entries;
}
