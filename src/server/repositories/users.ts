import { type User, UserSchema } from "@/lib/schemas/user";
import { ensureDevSeeded } from "../bootstrap";
import { redisKeys } from "../keys";
import { getRedis } from "../redis";

export async function upsertUser(input: User): Promise<User> {
  const user = UserSchema.parse({
    ...input,
    email: input.email.trim().toLowerCase(),
  });
  const redis = getRedis();

  await redis.set(redisKeys.user(user.id), user);
  await redis.set(redisKeys.userByEmail(user.email), user.id);

  return user;
}

export async function getUserById(userId: string): Promise<User | null> {
  await ensureDevSeeded();
  const raw = await getRedis().get(redisKeys.user(userId));
  if (!raw) return null;
  return UserSchema.parse(raw);
}

export async function getUserByEmail(email: string): Promise<User | null> {
  await ensureDevSeeded();
  const redis = getRedis();
  const userId = await redis.get<string>(redisKeys.userByEmail(email));
  if (!userId) return null;
  return getUserById(userId);
}
