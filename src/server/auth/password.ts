import bcrypt from "bcryptjs";

export const BCRYPT_COST = 12;

/**
 * Dummy bcrypt hash used to equalize login latency when an email is not found
 * (prevents timing-based account enumeration).
 */
const DUMMY_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKxGhu6P6N7E4s8oF5hZ1F8wM7z0h7h0V8k3W";

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, BCRYPT_COST);
}

export async function verifyPassword(
  plainPassword: string,
  passwordHash: string | null,
): Promise<boolean> {
  const targetHash = passwordHash ?? DUMMY_HASH;
  const matched = await bcrypt.compare(plainPassword, targetHash);
  return passwordHash !== null && matched;
}
