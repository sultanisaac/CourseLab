import { type Session, SessionSchema } from "@/lib/schemas/auth";
import type { User } from "@/lib/schemas/user";
import { generateSecureToken } from "../auth/tokens";
import { redisKeys } from "../keys";
import { getRedis } from "../redis";

export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const SLIDING_RENEWAL_THRESHOLD_MS = 1000 * 60 * 60 * 24; // renew TTL if >24h since lastSeen

export async function createSessionRecord(user: User, userAgent: string): Promise<Session> {
  const now = Date.now();
  const session: Session = SessionSchema.parse({
    id: generateSecureToken(),
    userId: user.id,
    role: user.role,
    createdAt: now,
    lastSeenAt: now,
    userAgent: userAgent.slice(0, 250),
  });

  const redis = getRedis();
  await redis.set(redisKeys.session(session.id), session, { ex: SESSION_TTL_SECONDS });
  await redis.sadd(redisKeys.userSessions(user.id), session.id);

  return session;
}

export async function getSessionRecord(sessionId: string): Promise<Session | null> {
  const redis = getRedis();
  const raw = await redis.get(redisKeys.session(sessionId));
  if (!raw) return null;

  const session = SessionSchema.parse(raw);

  // Sliding session renewal
  const now = Date.now();
  if (now - session.lastSeenAt > SLIDING_RENEWAL_THRESHOLD_MS) {
    const updated: Session = { ...session, lastSeenAt: now };
    await redis.set(redisKeys.session(session.id), updated, { ex: SESSION_TTL_SECONDS });
    return updated;
  }

  return session;
}

export async function deleteSessionRecord(sessionId: string): Promise<void> {
  const redis = getRedis();
  const raw = await redis.get(redisKeys.session(sessionId));
  if (raw) {
    const parsed = SessionSchema.safeParse(raw);
    if (parsed.success) {
      await redis.srem(redisKeys.userSessions(parsed.data.userId), sessionId);
    }
  }
  await redis.del(redisKeys.session(sessionId));
}

export async function destroyAllUserSessions(userId: string): Promise<number> {
  const redis = getRedis();
  const sessionsKey = redisKeys.userSessions(userId);
  const sessionIds = await redis.smembers(sessionsKey);
  if (sessionIds.length > 0) {
    await redis.del(...sessionIds.map((id) => redisKeys.session(id)));
  }
  await redis.del(sessionsKey);
  return sessionIds.length;
}
