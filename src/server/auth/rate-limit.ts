import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { getRedis, getUpstashCredentials, isUsingInMemoryRedis } from "../redis";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
}

const upstashLimiters = new Map<string, Ratelimit>();

function getUpstashLimiter(
  namespace: string,
  maxRequests: number,
  windowSeconds: number,
): Ratelimit | null {
  if (isUsingInMemoryRedis()) return null;
  const creds = getUpstashCredentials();
  if (!creds) return null;

  const cacheKey = `${namespace}:${maxRequests}:${windowSeconds}`;
  let limiter = upstashLimiters.get(cacheKey);
  if (!limiter) {
    const client = new Redis({ url: creds.url, token: creds.token });
    limiter = new Ratelimit({
      redis: client,
      limiter: Ratelimit.slidingWindow(maxRequests, `${windowSeconds} s`),
      prefix: `ratelimit:${namespace}`,
    });
    upstashLimiters.set(cacheKey, limiter);
  }
  return limiter;
}

/**
 * Rate limit check backed by `@upstash/ratelimit` when Upstash Redis is configured,
 * and an equivalent Redis TTL counter when running on the local in-memory fallback.
 */
export async function checkRateLimit(
  namespace: string,
  identifier: string,
  maxRequests: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const upstashLimiter = getUpstashLimiter(namespace, maxRequests, windowSeconds);
  if (upstashLimiter) {
    const res = await upstashLimiter.limit(identifier);
    return { allowed: res.success, remaining: res.remaining };
  }

  const redis = getRedis();
  const key = `ratelimit:${namespace}:${identifier}`;
  const current = Number((await redis.get<number | string>(key)) ?? 0);
  if (current >= maxRequests) {
    return { allowed: false, remaining: 0 };
  }

  const next = current + 1;
  await redis.set(key, next, { ex: windowSeconds });
  return { allowed: true, remaining: Math.max(maxRequests - next, 0) };
}

export const AUTH_RATE_LIMITS = {
  login: { max: 5, windowSec: 15 * 60 }, // 5 per 15 min per IP + email
  register: { max: 3, windowSec: 60 * 60 }, // 3 per hour per IP
  reset: { max: 3, windowSec: 60 * 60 }, // 3 per hour per email
  verifyResend: { max: 3, windowSec: 60 * 60 }, // 3 per hour per email
} as const;
