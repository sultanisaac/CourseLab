"use server";

import { headers } from "next/headers";
import { redirect } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import {
  ForgotPasswordInputSchema,
  LoginInputSchema,
  RegisterInputSchema,
  ResendVerificationInputSchema,
  ResetPasswordInputSchema,
} from "@/lib/schemas/auth";
import type { ActionResult } from "@/lib/schemas/common";
import {
  clearSessionCookie,
  deleteSessionRecord,
  destroyAllUserSessions,
  getCurrentAuth,
  getHomePathForRole,
  setSessionCookie,
} from "../auth/session";
import {
  loginWithPassword,
  registerAccount,
  requestPasswordReset,
  resendVerificationEmail,
  resetPasswordByToken,
  type RegisterSuccessData,
} from "../services/auth";

async function getClientMetadata(): Promise<{ ip: string; userAgent: string }> {
  const headerStore = await headers();
  const forwardedFor = headerStore.get("x-forwarded-for") ?? "local";
  const ip = forwardedFor.split(",")[0]?.trim() || "local";
  const userAgent = headerStore.get("user-agent") ?? "unknown";
  return { ip, userAgent };
}

function getValidationLocale(raw: unknown): Locale {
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

function mapZodAuthError(code: string | undefined, locale: Locale): string {
  const isEn = locale === "en";
  switch (code) {
    case "PASSWORD_TOO_SHORT":
      return isEn ? "Password must be at least 8 characters." : "Password minimal 8 karakter.";
    case "PASSWORD_NEEDS_LETTER":
      return isEn
        ? "Password must contain at least one letter."
        : "Password harus mengandung minimal 1 huruf.";
    case "PASSWORD_NEEDS_NUMBER":
      return isEn
        ? "Password must contain at least one number."
        : "Password harus mengandung minimal 1 angka.";
    case "PASSWORD_MISMATCH":
      return isEn ? "Password confirmation does not match." : "Konfirmasi password tidak cocok.";
    case "INVALID_PHONE":
      return isEn
        ? "Enter a valid Indonesian WhatsApp number (e.g. 0812... or +62812...)."
        : "Masukkan nomor WhatsApp Indonesia yang valid (contoh: 0812... atau +62812...).";
    default:
      return isEn
        ? "Please check your input and try again."
        : "Mohon periksa kembali data yang Anda masukkan.";
  }
}

export async function registerAction(
  rawInput: unknown,
): Promise<ActionResult<RegisterSuccessData>> {
  const locale = getValidationLocale(rawInput);
  const parsed = RegisterInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: mapZodAuthError(first?.message, locale),
      },
    };
  }

  const { ip } = await getClientMetadata();
  return registerAccount(parsed.data, ip);
}

export async function loginAction(
  rawInput: unknown,
): Promise<ActionResult<{ redirectPath: "/portal" | "/tutor" | "/admin"; locale: Locale }>> {
  const locale = getValidationLocale(rawInput);
  const parsed = LoginInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message:
          locale === "en"
            ? "Please enter a valid email and password."
            : "Mohon masukkan email dan password yang valid.",
      },
    };
  }

  const { ip, userAgent } = await getClientMetadata();
  const result = await loginWithPassword(parsed.data, ip, userAgent);
  if (!result.ok) return result;

  await setSessionCookie(result.data.sessionId);

  return {
    ok: true,
    data: {
      redirectPath: getHomePathForRole(result.data.user.role),
      locale: parsed.data.locale,
    },
  };
}

export async function resendVerificationAction(
  rawInput: unknown,
): Promise<ActionResult<{ devVerifyUrl?: string }>> {
  const locale = getValidationLocale(rawInput);
  const parsed = ResendVerificationInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message:
          locale === "en"
            ? "Please enter a valid email address."
            : "Mohon masukkan alamat email yang valid.",
      },
    };
  }
  return resendVerificationEmail(parsed.data);
}

export async function forgotPasswordAction(
  rawInput: unknown,
): Promise<ActionResult<{ devResetUrl?: string }>> {
  const locale = getValidationLocale(rawInput);
  const parsed = ForgotPasswordInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message:
          locale === "en"
            ? "Please enter a valid email address."
            : "Mohon masukkan alamat email yang valid.",
      },
    };
  }
  return requestPasswordReset(parsed.data);
}

export async function resetPasswordAction(
  rawInput: unknown,
): Promise<ActionResult<{ sessionsInvalidated: number }>> {
  const locale = getValidationLocale(rawInput);
  const parsed = ResetPasswordInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: mapZodAuthError(first?.message, locale),
      },
    };
  }
  const result = await resetPasswordByToken(parsed.data);
  if (result.ok) {
    await clearSessionCookie();
  }
  return result;
}

export async function logoutAction(locale: Locale): Promise<void> {
  const auth = await getCurrentAuth();
  if (auth) {
    await deleteSessionRecord(auth.session.id);
  }
  await clearSessionCookie();
  redirect({ href: "/masuk", locale });
}

export async function logoutAllDevicesAction(locale: Locale): Promise<void> {
  const auth = await getCurrentAuth();
  if (auth) {
    await destroyAllUserSessions(auth.user.id);
  }
  await clearSessionCookie();
  redirect({ href: "/masuk", locale });
}
