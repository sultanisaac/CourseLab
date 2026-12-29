import { type TrialBooking, TrialBookingSchema, type TrialStatus } from "@/lib/schemas/booking";
import { redisKeys } from "../keys";
import { getRedis } from "../redis";

export async function createTrialBooking(input: TrialBooking): Promise<TrialBooking> {
  const trial = TrialBookingSchema.parse(input);
  const redis = getRedis();

  await redis.set(redisKeys.trial(trial.id), trial);
  await redis.zadd(redisKeys.trialsAll(), { score: -trial.createdAt, member: trial.id });
  await redis.zadd(redisKeys.trialsByStatus(trial.status), {
    score: -trial.createdAt,
    member: trial.id,
  });

  return trial;
}

export async function getTrialBookingById(trialId: string): Promise<TrialBooking | null> {
  const raw = await getRedis().get(redisKeys.trial(trialId));
  if (!raw) return null;
  return TrialBookingSchema.parse(raw);
}

export async function updateTrialBooking(
  updated: TrialBooking,
  previousStatus?: TrialStatus,
): Promise<TrialBooking> {
  const trial = TrialBookingSchema.parse(updated);
  const redis = getRedis();

  await redis.set(redisKeys.trial(trial.id), trial);

  if (previousStatus && previousStatus !== trial.status) {
    await redis.zrem(redisKeys.trialsByStatus(previousStatus), trial.id);
    await redis.zadd(redisKeys.trialsByStatus(trial.status), {
      score: -trial.createdAt,
      member: trial.id,
    });
  }

  return trial;
}

export async function getAllTrialBookings(options?: {
  status?: TrialStatus;
}): Promise<TrialBooking[]> {
  const redis = getRedis();
  const indexKey = options?.status
    ? redisKeys.trialsByStatus(options.status)
    : redisKeys.trialsAll();
  const ids = await redis.zrange(indexKey, 0, -1);
  if (ids.length === 0) return [];

  const rows = await Promise.all(ids.map((id) => redis.get(redisKeys.trial(id))));
  return rows
    .filter((row): row is NonNullable<typeof row> => row !== null)
    .map((row) => TrialBookingSchema.parse(row))
    .sort((a, b) => b.createdAt - a.createdAt);
}
