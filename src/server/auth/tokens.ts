import crypto from "crypto";

export const EMAIL_VERIFY_TOKEN_TTL_SECONDS = 60 * 60 * 24; // 24 hours
export const PASSWORD_RESET_TOKEN_TTL_SECONDS = 60 * 60; // 1 hour

/**
 * Generates a cryptographically strong 32-byte (64-char hex) single-use token or session ID.
 */
export function generateSecureToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Constant-time string comparison (used for tokens/callback secrets).
 */
export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
