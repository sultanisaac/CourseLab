import { z } from "zod";
import { LocaleSchema, LocalizedStringSchema } from "./common";

export const FaqCategorySchema = z.enum(["booking", "payment", "classes", "portal"]);
export type FaqCategory = z.infer<typeof FaqCategorySchema>;

export const FaqItemSchema = z.object({
  id: z.string().min(1),
  category: FaqCategorySchema,
  question: LocalizedStringSchema,
  answer: LocalizedStringSchema,
  sortOrder: z.number().int().nonnegative(),
  active: z.boolean(),
});
export type FaqItem = z.infer<typeof FaqItemSchema>;

export const TestimonialSchema = z.object({
  id: z.string().min(1),
  authorName: z.string().min(1),
  authorRole: LocalizedStringSchema,
  programSlug: z.string().min(1),
  programCategory: z.enum(["language", "bimbel"]),
  rating: z.number().int().min(1).max(5),
  achievementBadge: LocalizedStringSchema.nullable(),
  quote: LocalizedStringSchema,
  featured: z.boolean(),
  createdAt: z.number().int(),
});
export type Testimonial = z.infer<typeof TestimonialSchema>;

export const BlogSectionSchema = z.object({
  heading: LocalizedStringSchema,
  body: LocalizedStringSchema,
});
export type BlogSection = z.infer<typeof BlogSectionSchema>;

export const BlogPostSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  category: z.enum(["language-tips", "exam-prep", "bimbel", "parent-guide"]),
  title: LocalizedStringSchema,
  excerpt: LocalizedStringSchema,
  sections: z.array(BlogSectionSchema).min(1),
  tags: z.array(z.string().min(1)),
  authorName: z.string().min(1),
  readingMinutes: z.number().int().positive(),
  publishedAt: z.string().min(1), // ISO date string
  published: z.boolean(),
});
export type BlogPost = z.infer<typeof BlogPostSchema>;

export const ContactFormInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(150),
  phone: z
    .string()
    .trim()
    .regex(/^(\+62|62|0)8[1-9][0-9]{6,11}$/, "Invalid Indonesian WhatsApp/phone format"),
  topic: z.enum(["language", "bimbel", "trial", "corporate", "other"]),
  message: z.string().trim().min(10).max(2000),
  locale: LocaleSchema,
});
export type ContactFormInput = z.infer<typeof ContactFormInputSchema>;

export const ContactInquirySchema = ContactFormInputSchema.extend({
  id: z.string().min(1),
  createdAt: z.number().int(),
});
export type ContactInquiry = z.infer<typeof ContactInquirySchema>;
