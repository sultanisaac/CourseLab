import { beforeEach, describe, expect, it } from "vitest";
import { ContactFormInputSchema } from "@/lib/schemas/cms";
import {
  buildCourseJsonLd,
  buildFaqJsonLd,
  buildPageMetadata,
  buildReviewsJsonLd,
} from "@/lib/seo";
import { resetDevSeedStateForTesting } from "@/server/bootstrap";
import { InMemoryRedisStore, setRedisForTesting } from "@/server/redis";
import {
  createContactInquiry,
  getAllBlogPosts,
  getAllContactInquiries,
  getAllFaqs,
  getAllTestimonials,
  getBlogPostBySlug,
  getProgramBySlug,
} from "@/server/repositories";

describe("Phase 2 CMS repositories", () => {
  beforeEach(() => {
    setRedisForTesting(new InMemoryRedisStore(), true);
    resetDevSeedStateForTesting();
  });

  it("reads FAQs grouped by category", async () => {
    const allFaqs = await getAllFaqs({ activeOnly: true });
    const paymentFaqs = await getAllFaqs({ activeOnly: true, category: "payment" });

    expect(allFaqs.length).toBeGreaterThanOrEqual(8);
    expect(paymentFaqs.length).toBeGreaterThanOrEqual(2);
    expect(paymentFaqs.every((f) => f.category === "payment")).toBe(true);
  });

  it("reads testimonials and blog posts from Redis", async () => {
    const testimonials = await getAllTestimonials();
    const featured = await getAllTestimonials({ featuredOnly: true });
    const posts = await getAllBlogPosts({ publishedOnly: true });

    expect(testimonials.length).toBeGreaterThanOrEqual(6);
    expect(featured.length).toBeGreaterThanOrEqual(4);
    expect(posts.length).toBeGreaterThanOrEqual(4);

    const jlptPost = await getBlogPostBySlug("cara-lulus-jlpt-n4-dalam-6-bulan");
    expect(jlptPost?.title.en).toContain("JLPT N4");
    expect(jlptPost?.sections.length).toBeGreaterThan(0);
  });

  it("stores and lists contact inquiries and validates phone numbers", async () => {
    const invalid = ContactFormInputSchema.safeParse({
      name: "Test",
      email: "test@example.com",
      phone: "12345",
      topic: "language",
      message: "Short",
      locale: "id",
    });
    expect(invalid.success).toBe(false);

    const valid = ContactFormInputSchema.parse({
      name: "Ibu Sari",
      email: "sari@example.com",
      phone: "+6281234567890",
      topic: "trial",
      message: "Saya ingin menanyakan jadwal kelas Mandarin untuk anak usia 9 tahun.",
      locale: "id",
    });

    await createContactInquiry({
      ...valid,
      id: "inq-test-1",
      createdAt: Date.now(),
    });

    const list = await getAllContactInquiries();
    expect(list).toHaveLength(1);
    expect(list[0]?.id).toBe("inq-test-1");
  });
});

describe("SEO metadata & JSON-LD builders", () => {
  beforeEach(() => {
    setRedisForTesting(new InMemoryRedisStore(), true);
    resetDevSeedStateForTesting();
  });

  it("builds hreflang alternates with Indonesian x-default", () => {
    const meta = buildPageMetadata({
      locale: "en",
      title: "Class Schedule",
      description: "Weekly WIB schedule",
      pathId: "/jadwal",
      pathEn: "/schedule",
    });

    expect(meta.alternates?.canonical).toBe("/en/schedule");
    expect(meta.alternates?.languages).toEqual({
      id: "/id/jadwal",
      en: "/en/schedule",
      "x-default": "/id/jadwal",
    });
  });

  it("builds Course, FAQPage, and AggregateRating JSON-LD schemas", async () => {
    const mandarin = await getProgramBySlug("mandarin");
    expect(mandarin).not.toBeNull();
    if (mandarin) {
      const courseLd = buildCourseJsonLd(mandarin, "en", "/programs/languages/mandarin");
      expect(courseLd["@type"]).toBe("Course");
      expect(courseLd.name).toBe("Mandarin Chinese");
    }

    const faqs = await getAllFaqs({ activeOnly: true });
    const faqLd = buildFaqJsonLd(faqs, "id");
    expect(faqLd["@type"]).toBe("FAQPage");
    expect(faqLd.mainEntity.length).toBe(faqs.length);

    const reviews = await getAllTestimonials();
    const reviewLd = buildReviewsJsonLd(reviews, "en");
    expect(reviewLd.aggregateRating.reviewCount).toBe(reviews.length);
    expect(reviewLd.aggregateRating.ratingValue).toBeGreaterThanOrEqual(4.5);
  });
});
