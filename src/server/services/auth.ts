import { nanoid } from "nanoid";
import type { Locale } from "@/i18n/routing";
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResendVerificationInput,
  ResetPasswordInput,
} from "@/lib/schemas/auth";
import type { ActionResult } from "@/lib/schemas/common";
import type { User } from "@/lib/schemas/user";
import { hashPassword, verifyPassword } from "../auth/password";
import { AUTH_RATE_LIMITS, checkRateLimit } from "../auth/rate-limit";
import {
  EMAIL_VERIFY_TOKEN_TTL_SECONDS,
  generateSecureToken,
  PASSWORD_RESET_TOKEN_TTL_SECONDS,
} from "../auth/tokens";
import { redisKeys } from "../keys";
import { getRedis } from "../redis";
import { createSessionRecord, destroyAllUserSessions } from "../repositories/sessions";
import { getUserByEmail, getUserById, upsertUser } from "../repositories/users";
import { sendPasswordResetEmail, sendVerificationEmail } from "./email";

export interface RegisterSuccessData {
  userId: string;
  email: string;
  devVerifyUrl?: string;
}

export async function registerAccount(
  input: RegisterInput,
  clientIp: string,
): Promise<ActionResult<RegisterSuccessData>> {
  const rl = await checkRateLimit(
    "register",
    clientIp,
    AUTH_RATE_LIMITS.register.max,
    AUTH_RATE_LIMITS.register.windowSec,
  );
  if (!rl.allowed) {
    return {
      ok: false,
      error: {
        code: "RATE_LIMITED",
        message:
          input.locale === "en"
            ? "Too many registration attempts. Please try again in an hour."
            : "Terlalu banyak percobaan pendaftaran. Silakan coba lagi dalam 1 jam.",
      },
    };
  }

  const existing = await getUserByEmail(input.email);
  if (existing) {
    return {
      ok: false,
      error: {
        code: "EMAIL_EXISTS",
        message:
          input.locale === "en"
            ? "An account with this email already exists. Please log in or reset your password."
            : "Email ini sudah terdaftar. Silakan masuk atau gunakan Lupa Password.",
      },
    };
  }

  const passwordHash = await hashPassword(input.password);
  const user: User = {
    id: `usr-${nanoid(12)}`,
    name: input.name,
    email: input.email,
    phone: input.phone,
    passwordHash,
    role: input.accountType,
    preferredLocale: input.locale,
    emailVerifiedAt: null,
    createdAt: Date.now(),
  };

  await upsertUser(user);

  const token = generateSecureToken();
  await getRedis().set(redisKeys.verifyToken(token), user.id, {
    ex: EMAIL_VERIFY_TOKEN_TTL_SECONDS,
  });

  const emailRes = await sendVerificationEmail({
    to: user.email,
    name: user.name,
    locale: user.preferredLocale,
    token,
  });

  return {
    ok: true,
    data: {
      userId: user.id,
      email: user.email,
      devVerifyUrl: emailRes.devPreviewUrl,
    },
  };
}

export async function verifyEmailByToken(
  token: string,
  locale: Locale,
): Promise<ActionResult<{ email: string; preferredLocale: Locale }>> {
  const trimmed = token.trim();
  if (trimmed.length < 32) {
    return {
      ok: false,
      error: {
        code: "INVALID_TOKEN",
        message:
          locale === "en"
            ? "This verification link is invalid or has expired."
            : "Tautan verifikasi tidak valid atau sudah kedaluwarsa.",
      },
    };
  }

  const redis = getRedis();
  const key = redisKeys.verifyToken(trimmed);
  const userId = await redis.get<string>(key);
  if (!userId) {
    return {
      ok: false,
      error: {
        code: "TOKEN_EXPIRED",
        message:
          locale === "en"
            ? "This verification link is invalid or has already been used."
            : "Tautan verifikasi tidak valid atau sudah pernah digunakan.",
      },
    };
  }

  // Single-use token: delete immediately
  await redis.del(key);

  const user = await getUserById(userId);
  if (!user) {
    return {
      ok: false,
      error: {
        code: "USER_NOT_FOUND",
        message: locale === "en" ? "Account not found." : "Akun tidak ditemukan.",
      },
    };
  }

  if (!user.emailVerifiedAt) {
    await upsertUser({
      ...user,
      emailVerifiedAt: Date.now(),
    });
  }

  return {
    ok: true,
    data: {
      email: user.email,
      preferredLocale: user.preferredLocale,
    },
  };
}

export async function resendVerificationEmail(
  input: ResendVerificationInput,
): Promise<ActionResult<{ devVerifyUrl?: string }>> {
  const rl = await checkRateLimit(
    "verify-resend",
    input.email,
    AUTH_RATE_LIMITS.verifyResend.max,
    AUTH_RATE_LIMITS.verifyResend.windowSec,
  );
  if (!rl.allowed) {
    return {
      ok: false,
      error: {
        code: "RATE_LIMITED",
        message:
          input.locale === "en"
            ? "Too many verification email requests. Please wait an hour."
            : "Terlalu banyak permintaan kirim ulang verifikasi. Silakan coba 1 jam lagi.",
      },
    };
  }

  const user = await getUserByEmail(input.email);
  if (!user || user.emailVerifiedAt) {
    // Generic success to prevent account enumeration
    return { ok: true, data: {} };
  }

  const token = generateSecureToken();
  await getRedis().set(redisKeys.verifyToken(token), user.id, {
    ex: EMAIL_VERIFY_TOKEN_TTL_SECONDS,
  });

  const emailRes = await sendVerificationEmail({
    to: user.email,
    name: user.name,
    locale: input.locale,
    token,
  });

  return {
    ok: true,
    data: { devVerifyUrl: emailRes.devPreviewUrl },
  };
}

export interface LoginSuccessData {
  sessionId: string;
  user: User;
}

export async function loginWithPassword(
  input: LoginInput,
  clientIp: string,
  userAgent: string,
): Promise<ActionResult<LoginSuccessData>> {
  const rlKey = `${clientIp}:${input.email}`;
  const rl = await checkRateLimit(
    "login",
    rlKey,
    AUTH_RATE_LIMITS.login.max,
    AUTH_RATE_LIMITS.login.windowSec,
  );

  if (!rl.allowed) {
    return {
      ok: false,
      error: {
        code: "RATE_LIMITED",
        message:
          input.locale === "en"
            ? "Too many login attempts. Please try again in 15 minutes."
            : "Terlalu banyak percobaan masuk. Silakan coba lagi dalam 15 menit.",
      },
    };
  }

  const user = await getUserByEmail(input.email);
  const passwordValid = await verifyPassword(input.password, user?.passwordHash ?? null);

  if (!user || !passwordValid) {
    // Generic message to prevent account enumeration (§6)
    return {
      ok: false,
      error: {
        code: "INVALID_CREDENTIALS",
        message:
          input.locale === "en" ? "Invalid email or password." : "Email atau password salah.",
      },
    };
  }

  if (!user.emailVerifiedAt) {
    return {
      ok: false,
      error: {
        code: "EMAIL_NOT_VERIFIED",
        message:
          input.locale === "en"
            ? "Please verify your email address before logging in."
            : "Silakan verifikasi alamat email Anda terlebih dahulu sebelum masuk.",
      },
    };
  }

  const session = await createSessionRecord(user, userAgent);

  return {
    ok: true,
    data: {
      sessionId: session.id,
      user,
    },
  };
}

export async function requestPasswordReset(
  input: ForgotPasswordInput,
): Promise<ActionResult<{ devResetUrl?: string }>> {
  const rl = await checkRateLimit(
    "reset",
    input.email,
    AUTH_RATE_LIMITS.reset.max,
    AUTH_RATE_LIMITS.reset.windowSec,
  );
  if (!rl.allowed) {
    return {
      ok: false,
      error: {
        code: "RATE_LIMITED",
        message:
          input.locale === "en"
            ? "Too many password reset requests. Please try again in an hour."
            : "Terlalu banyak permintaan reset password. Silakan coba lagi dalam 1 jam.",
      },
    };
  }

  const user = await getUserByEmail(input.email);
  if (!user) {
    // Generic success to prevent account enumeration (§6)
    return { ok: true, data: {} };
  }

  const token = generateSecureToken();
  await getRedis().set(redisKeys.resetToken(token), user.id, {
    ex: PASSWORD_RESET_TOKEN_TTL_SECONDS,
  });

  const emailRes = await sendPasswordResetEmail({
    to: user.email,
    name: user.name,
    locale: input.locale,
    token,
  });

  return {
    ok: true,
    data: { devResetUrl: emailRes.devPreviewUrl },
  };
}

export async function resetPasswordByToken(
  input: ResetPasswordInput,
): Promise<ActionResult<{ sessionsInvalidated: number }>> {
  const redis = getRedis();
  const key = redisKeys.resetToken(input.token);
  const userId = await redis.get<string>(key);

  if (!userId) {
    return {
      ok: false,
      error: {
        code: "INVALID_OR_EXPIRED_TOKEN",
        message:
          input.locale === "en"
            ? "This password reset link is invalid or has expired."
            : "Tautan reset password tidak valid atau sudah kedaluwarsa.",
      },
    };
  }

  // Single-use token: delete immediately
  await redis.del(key);

  const user = await getUserById(userId);
  if (!user) {
    return {
      ok: false,
      error: {
        code: "USER_NOT_FOUND",
        message: input.locale === "en" ? "Account not found." : "Akun tidak ditemukan.",
      },
    };
  }

  const newHash = await hashPassword(input.password);
  await upsertUser({
    ...user,
    passwordHash: newHash,
  });

  // Invalidate ALL existing sessions across all devices (§6)
  const sessionsInvalidated = await destroyAllUserSessions(user.id);

  return {
    ok: true,
    data: { sessionsInvalidated },
  };
}
