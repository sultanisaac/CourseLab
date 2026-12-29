import { z } from "zod";
import {
  type BlogPost,
  BlogPostSchema,
  type ContactInquiry,
  ContactInquirySchema,
  type FaqCategory,
  type FaqItem,
  FaqItemSchema,
  type Testimonial,
  TestimonialSchema,
} from "@/lib/schemas/cms";
import { ensureDevSeeded } from "../bootstrap";
import { redisKeys } from "../keys";
import { getRedis } from "../redis";

const FaqListSchema = z.array(FaqItemSchema);
const TestimonialListSchema = z.array(TestimonialSchema);

export async function saveFaqs(items: FaqItem[]): Promise<FaqItem[]> {
  const parsed = FaqListSchema.parse(items);
  await getRedis().set(redisKeys.faqContent(), parsed);
  return parsed;
}

export async function getAllFaqs(options?: {
  activeOnly?: boolean;
  category?: FaqCategory;
}): Promise<FaqItem[]> {
  await ensureDevSeeded();
  const raw = await getRedis().get(redisKeys.faqContent());
  if (!raw) return [];
  let items = FaqListSchema.parse(raw).sort((a, b) => a.sortOrder - b.sortOrder);
  if (options?.activeOnly) {
    items = items.filter((item) => item.active);
  }
  if (options?.category) {
    items = items.filter((item) => item.category === options.category);
  }
  return items;
}

export async function saveTestimonials(items: Testimonial[]): Promise<Testimonial[]> {
  const parsed = TestimonialListSchema.parse(items);
  await getRedis().set(redisKeys.testimonialsContent(), parsed);
  return parsed;
}

export async function getAllTestimonials(options?: {
  featuredOnly?: boolean;
  category?: "language" | "bimbel";
}): Promise<Testimonial[]> {
  await ensureDevSeeded();
  const raw = await getRedis().get(redisKeys.testimonialsContent());
  if (!raw) return [];
  let items = TestimonialListSchema.parse(raw).sort((a, b) => b.createdAt - a.createdAt);
  if (options?.featuredOnly) {
    items = items.filter((item) => item.featured);
  }
  if (options?.category) {
    items = items.filter((item) => item.programCategory === options.category);
  }
  return items;
}

export async function upsertBlogPost(input: BlogPost): Promise<BlogPost> {
  const post = BlogPostSchema.parse({
    ...input,
    slug: input.slug.trim().toLowerCase(),
  });
  const redis = getRedis();
  await redis.set(redisKeys.post(post.slug), post);
  await redis.zadd(redisKeys.postsAll(), {
    score: -new Date(post.publishedAt).getTime(),
    member: post.slug,
  });
  return post;
}

export async function getBlogPostBySlug(slug: string): Promise<BlogPost | null> {
  await ensureDevSeeded();
  const raw = await getRedis().get(redisKeys.post(slug));
  if (!raw) return null;
  return BlogPostSchema.parse(raw);
}

export async function getAllBlogPosts(options?: { publishedOnly?: boolean }): Promise<BlogPost[]> {
  await ensureDevSeeded();
  const redis = getRedis();
  const slugs = await redis.zrange(redisKeys.postsAll(), 0, -1);
  if (slugs.length === 0) return [];
  const rows = await Promise.all(slugs.map((slug) => redis.get(redisKeys.post(slug))));
  const parsed = rows
    .filter((row): row is NonNullable<typeof row> => row !== null)
    .map((row) => BlogPostSchema.parse(row))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  return options?.publishedOnly ? parsed.filter((p) => p.published) : parsed;
}

export async function createContactInquiry(input: ContactInquiry): Promise<ContactInquiry> {
  const inquiry = ContactInquirySchema.parse(input);
  const redis = getRedis();
  await redis.set(redisKeys.contactInquiry(inquiry.id), inquiry);
  await redis.zadd(redisKeys.contactInquiriesAll(), {
    score: inquiry.createdAt,
    member: inquiry.id,
  });
  return inquiry;
}

export async function getAllContactInquiries(): Promise<ContactInquiry[]> {
  const redis = getRedis();
  const ids = await redis.zrange(redisKeys.contactInquiriesAll(), 0, -1);
  if (ids.length === 0) return [];
  const rows = await Promise.all(ids.map((id) => redis.get(redisKeys.contactInquiry(id))));
  return rows
    .filter((row): row is NonNullable<typeof row> => row !== null)
    .map((row) => ContactInquirySchema.parse(row))
    .sort((a, b) => b.createdAt - a.createdAt);
}
