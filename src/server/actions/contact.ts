"use server";

import { headers } from "next/headers";
import { nanoid } from "nanoid";
import { ContactFormInputSchema, type ContactInquiry } from "@/lib/schemas/cms";
import type { ActionResult } from "@/lib/schemas/common";
import { createContactInquiry } from "@/server/repositories";
import { getRedis } from "@/server/redis";

const CONTACT_RATE_LIMIT_MAX = 5;
const CONTACT_RATE_LIMIT_WINDOW_SEC = 60 * 15;

export async function submitContactInquiryAction(
  rawInput: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = ContactFormInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const locale =
      typeof rawInput === "object" && rawInput !== null && "locale" in rawInput
        ? (rawInput as { locale?: string }).locale
        : "id";
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message:
          locale === "en"
            ? `Please check your input: ${firstIssue?.message ?? "Invalid form fields."}`
            : `Mohon periksa kembali isian formulir Anda (${firstIssue?.path.join(".") || "input tidak valid"}).`,
      },
    };
  }

  const data = parsed.data;

  // Rate limit by client IP (works with both live Upstash Redis and in-memory fallback)
  const headerStore = await headers();
  const forwardedFor = headerStore.get("x-forwarded-for") ?? "local";
  const clientIp = forwardedFor.split(",")[0]?.trim() || "local";
  const rlKey = `ratelimit:contact:${clientIp}`;
  const redis = getRedis();
  const currentCount = Number((await redis.get<number | string>(rlKey)) ?? 0);

  if (currentCount >= CONTACT_RATE_LIMIT_MAX) {
    return {
      ok: false,
      error: {
        code: "RATE_LIMITED",
        message:
          data.locale === "en"
            ? "Too many messages sent recently. Please try again in 15 minutes or reach us via WhatsApp."
            : "Terlalu banyak pesan dikirim dalam waktu singkat. Silakan coba lagi 15 menit lagi atau hubungi kami via WhatsApp.",
      },
    };
  }

  await redis.set(rlKey, currentCount + 1, { ex: CONTACT_RATE_LIMIT_WINDOW_SEC });

  const inquiry: ContactInquiry = {
    ...data,
    id: `inq-${nanoid(10)}`,
    createdAt: Date.now(),
  };

  await createContactInquiry(inquiry);

  return {
    ok: true,
    data: { id: inquiry.id },
  };
}
