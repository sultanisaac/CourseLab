"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import type { Locale } from "@/i18n/routing";
import {
  BookTrialInputSchema,
  SubmitPlacementInputSchema,
  type TrialBooking,
  UpdateTrialStatusInputSchema,
} from "@/lib/schemas/booking";
import type { ActionResult } from "@/lib/schemas/common";
import { getCurrentUser } from "../auth/session";
import {
  bookTrial,
  type BookTrialResultData,
  updateTrialPipelineStatus,
} from "../services/booking";
import { evaluatePlacementQuiz, type PlacementResultData } from "../services/placement";

async function getClientIp(): Promise<string> {
  const headerStore = await headers();
  const forwarded = headerStore.get("x-forwarded-for") ?? "local";
  return forwarded.split(",")[0]?.trim() || "local";
}

function getLocaleFromRaw(raw: unknown): Locale {
  if (
    typeof raw === "object" &&
    raw !== null &&
    "locale" in raw &&
    (raw as { locale?: unknown }).locale === "en"
  ) {
    return "en";
  }
  return "id";
}

export async function bookTrialAction(
  rawInput: unknown,
): Promise<ActionResult<BookTrialResultData>> {
  const locale = getLocaleFromRaw(rawInput);
  const parsed = BookTrialInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message:
          issue?.message === "INVALID_PHONE"
            ? locale === "en"
              ? "Please enter a valid Indonesian WhatsApp number (08... or +62...)."
              : "Mohon masukkan nomor WhatsApp Indonesia yang valid (08... atau +62...)."
            : issue?.message === "SCHEDULE_REQUIRED"
              ? locale === "en"
                ? "Please choose a class or time slot first."
                : "Mohon pilih jadwal kelas atau slot waktu terlebih dahulu."
              : locale === "en"
                ? "Please review all required booking fields."
                : "Mohon lengkapi semua kolom pemesanan yang wajib diisi.",
      },
    };
  }

  const [clientIp, currentUser] = await Promise.all([getClientIp(), getCurrentUser()]);
  const result = await bookTrial(parsed.data, {
    clientIp,
    userId: currentUser?.id ?? null,
  });

  if (result.ok) {
    revalidatePath(`/${locale}/jadwal`);
    revalidatePath(`/${locale}/admin/trial`);
  }

  return result;
}

export async function submitPlacementTestAction(
  rawInput: unknown,
): Promise<ActionResult<PlacementResultData>> {
  const locale = getLocaleFromRaw(rawInput);
  const parsed = SubmitPlacementInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message:
          issue?.message === "INVALID_PHONE"
            ? locale === "en"
              ? "Please enter a valid Indonesian WhatsApp number (08... or +62...)."
              : "Mohon masukkan nomor WhatsApp Indonesia yang valid (08... atau +62...)."
            : locale === "en"
              ? "Please fill in your name, email, WhatsApp number, and privacy consent to view results."
              : "Mohon lengkapi nama, email, nomor WhatsApp, dan persetujuan privasi untuk melihat hasil.",
      },
    };
  }

  return evaluatePlacementQuiz(parsed.data);
}

export async function updateTrialStatusAction(
  rawInput: unknown,
): Promise<ActionResult<TrialBooking>> {
  const locale = getLocaleFromRaw(rawInput);
  const parsed = UpdateTrialStatusInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: locale === "en" ? "Invalid trial status update." : "Pembaruan status tidak valid.",
      },
    };
  }

  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== "admin") {
    return {
      ok: false,
      error: {
        code: "FORBIDDEN",
        message: locale === "en" ? "Admin authorization required." : "Akses khusus Admin.",
      },
    };
  }

  const result = await updateTrialPipelineStatus({
    trialId: parsed.data.trialId,
    status: parsed.data.status,
    adminNote: parsed.data.adminNote,
  });

  if (result.ok) {
    revalidatePath(`/${locale}/admin/trial`);
    revalidatePath(`/${locale}/jadwal`);
  }

  return result;
}
