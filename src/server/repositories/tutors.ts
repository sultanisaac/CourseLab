import { type Tutor, TutorSchema } from "@/lib/schemas/catalog";
import { redisKeys } from "../keys";
import { getRedis } from "../redis";
import { ensureDevSeeded } from "../bootstrap";

export async function upsertTutor(input: Tutor): Promise<Tutor> {
  const tutor = TutorSchema.parse(input);
  const redis = getRedis();

  await redis.set(redisKeys.tutor(tutor.id), tutor);
  await redis.set(redisKeys.tutorBySlug(tutor.slug), tutor.id);
  await redis.zadd(redisKeys.tutorsAll(), {
    score: -tutor.experienceYears,
    member: tutor.id,
  });

  return tutor;
}

export async function getTutorById(id: string): Promise<Tutor | null> {
  await ensureDevSeeded();
  const raw = await getRedis().get(redisKeys.tutor(id));
  if (!raw) return null;
  return TutorSchema.parse(raw);
}

export async function getTutorBySlug(slug: string): Promise<Tutor | null> {
  await ensureDevSeeded();
  const id = await getRedis().get<string>(redisKeys.tutorBySlug(slug));
  if (!id) return null;
  return getTutorById(id);
}

export async function getAllTutors(options?: { activeOnly?: boolean }): Promise<Tutor[]> {
  await ensureDevSeeded();
  const redis = getRedis();
  const ids = await redis.zrange(redisKeys.tutorsAll(), 0, -1);
  if (ids.length === 0) return [];

  const rows = await Promise.all(ids.map((id) => redis.get(redisKeys.tutor(id))));
  const parsed = rows
    .filter((row): row is NonNullable<typeof row> => row !== null)
    .map((row) => TutorSchema.parse(row));

  return options?.activeOnly ? parsed.filter((t) => t.active) : parsed;
}
