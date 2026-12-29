import { beforeEach, describe, expect, it } from "vitest";
import { RegisterInputSchema, normalizeIndonesianPhone } from "@/lib/schemas/auth";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import {
  createSessionRecord,
  deleteSessionRecord,
  destroyAllUserSessions,
  getSessionRecord,
} from "@/server/repositories/sessions";
import { generateSecureToken, safeEqual } from "@/server/auth/tokens";
import { resetDevSeedStateForTesting } from "@/server/bootstrap";
import { InMemoryRedisStore, setRedisForTesting } from "@/server/redis";
import {
  loginWithPassword,
  registerAccount,
  requestPasswordReset,
  resetPasswordByToken,
  verifyEmailByToken,
} from "@/server/services/auth";

describe("Phase 3 auth primitives (hashing, tokens, phone normalization)", () => {
  it("hashes passwords with bcrypt cost 12 and verifies correctly", async () => {
    const hash = await hashPassword("SecretPass123");
    expect(hash).toMatch(/^\$2[aby]\$12\$/);
    expect(hash).not.toContain("SecretPass123");
    expect(await verifyPassword("SecretPass123", hash)).toBe(true);
    expect(await verifyPassword("WrongPass123", hash)).toBe(false);
    expect(await verifyPassword("SecretPass123", null)).toBe(false);
  });

  it("generates unique 64-char hex tokens and compares in constant time", () => {
    const t1 = generateSecureToken();
    const t2 = generateSecureToken();
    expect(t1).toMatch(/^[a-f0-9]{64}$/);
    expect(t2).toMatch(/^[a-f0-9]{64}$/);
    expect(t1).not.toBe(t2);
    expect(safeEqual(t1, t1)).toBe(true);
    expect(safeEqual(t1, t2)).toBe(false);
    expect(safeEqual("short", "longer")).toBe(false);
  });

  it("normalizes Indonesian WhatsApp numbers and enforces strong passwords", () => {
    expect(normalizeIndonesianPhone("0812-3456-7890")).toBe("+6281234567890");
    expect(normalizeIndonesianPhone("6281234567890")).toBe("+6281234567890");

    const weak = RegisterInputSchema.safeParse({
      name: "Parent User",
      email: "parent@example.com",
      phone: "081234567890",
      password: "onlyletters",
      accountType: "parent",
      consent: true,
      locale: "id",
    });
    expect(weak.success).toBe(false);
  });
});

describe("Phase 3 Redis sessions & auth flows", () => {
  beforeEach(() => {
    setRedisForTesting(new InMemoryRedisStore(), true);
    resetDevSeedStateForTesting();
    delete process.env.RESEND_API_KEY;
    delete process.env.VERCEL;
  });

  it("supports register -> single-use verify -> login -> multi-device session invalidation", async () => {
    const reg = await registerAccount(
      {
        name: "Ibu Dian",
        email: "dian@example.com",
        phone: "+6281299990001",
        password: "Password123",
        accountType: "parent",
        consent: true,
        locale: "en",
      },
      "127.0.0.1",
    );
    expect(reg.ok).toBe(true);
    if (!reg.ok) return;
    expect(reg.data.devVerifyUrl).toContain("/en/verify-email?token=");

    // Cannot log in before verifying email
    const unverifiedLogin = await loginWithPassword(
      { email: "dian@example.com", password: "Password123", locale: "en" },
      "127.0.0.1",
      "vitest",
    );
    expect(unverifiedLogin.ok).toBe(false);
    if (!unverifiedLogin.ok) {
      expect(unverifiedLogin.error.code).toBe("EMAIL_NOT_VERIFIED");
    }

    // Verify with single-use token
    const token = new URL(reg.data.devVerifyUrl ?? "").searchParams.get("token") ?? "";
    const verified = await verifyEmailByToken(token, "en");
    expect(verified.ok).toBe(true);

    // Reusing the same token fails
    const reused = await verifyEmailByToken(token, "en");
    expect(reused.ok).toBe(false);

    // Log in succeeds and creates session
    const loginRes = await loginWithPassword(
      { email: "dian@example.com", password: "Password123", locale: "en" },
      "127.0.0.1",
      "Device-1",
    );
    expect(loginRes.ok).toBe(true);
    if (!loginRes.ok) return;

    const s1 = await getSessionRecord(loginRes.data.sessionId);
    expect(s1?.userId).toBe(loginRes.data.user.id);

    // Create a second session on another device and invalidate all sessions
    const s2 = await createSessionRecord(loginRes.data.user, "Device-2");
    expect(await getSessionRecord(s2.id)).not.toBeNull();

    await deleteSessionRecord(s2.id);
    expect(await getSessionRecord(s2.id)).toBeNull();

    const s3 = await createSessionRecord(loginRes.data.user, "Device-3");
    const clearedCount = await destroyAllUserSessions(loginRes.data.user.id);
    expect(clearedCount).toBe(2);
    expect(await getSessionRecord(loginRes.data.sessionId)).toBeNull();
    expect(await getSessionRecord(s3.id)).toBeNull();
  });

  it("enforces login rate limiting (5 attempts per 15 min) and generic error messages", async () => {
    for (let i = 0; i < 5; i += 1) {
      const attempt = await loginWithPassword(
        { email: "nobody@example.com", password: "WrongPassword1", locale: "id" },
        "10.0.0.99",
        "vitest",
      );
      expect(attempt.ok).toBe(false);
      if (!attempt.ok) {
        expect(attempt.error.code).toBe("INVALID_CREDENTIALS");
        expect(attempt.error.message).toBe("Email atau password salah.");
      }
    }

    const sixth = await loginWithPassword(
      { email: "nobody@example.com", password: "WrongPassword1", locale: "id" },
      "10.0.0.99",
      "vitest",
    );
    expect(sixth.ok).toBe(false);
    if (!sixth.ok) {
      expect(sixth.error.code).toBe("RATE_LIMITED");
    }
  });

  it("resets password via single-use token and invalidates all active sessions", async () => {
    const reg = await registerAccount(
      {
        name: "Budi Student",
        email: "budi.student@example.com",
        phone: "+6281288887777",
        password: "OldPassword1",
        accountType: "student",
        consent: true,
        locale: "id",
      },
      "127.0.0.2",
    );
    expect(reg.ok).toBe(true);
    if (!reg.ok) return;

    const verifyToken = new URL(reg.data.devVerifyUrl ?? "").searchParams.get("token") ?? "";
    await verifyEmailByToken(verifyToken, "id");

    const login1 = await loginWithPassword(
      { email: "budi.student@example.com", password: "OldPassword1", locale: "id" },
      "127.0.0.2",
      "vitest",
    );
    expect(login1.ok).toBe(true);
    if (!login1.ok) return;

    const forgot = await requestPasswordReset({
      email: "budi.student@example.com",
      locale: "id",
    });
    expect(forgot.ok).toBe(true);
    if (!forgot.ok) return;

    const resetToken = new URL(forgot.data.devResetUrl ?? "").searchParams.get("token") ?? "";
    const resetRes = await resetPasswordByToken({
      token: resetToken,
      password: "NewPassword9",
      confirmPassword: "NewPassword9",
      locale: "id",
    });
    expect(resetRes.ok).toBe(true);
    if (resetRes.ok) {
      expect(resetRes.data.sessionsInvalidated).toBe(1);
    }

    // Previous session must be invalidated
    expect(await getSessionRecord(login1.data.sessionId)).toBeNull();

    // Old password rejected, new password accepted
    const oldAttempt = await loginWithPassword(
      { email: "budi.student@example.com", password: "OldPassword1", locale: "id" },
      "127.0.0.3",
      "vitest",
    );
    expect(oldAttempt.ok).toBe(false);

    const newAttempt = await loginWithPassword(
      { email: "budi.student@example.com", password: "NewPassword9", locale: "id" },
      "127.0.0.3",
      "vitest",
    );
    expect(newAttempt.ok).toBe(true);
  });
});
