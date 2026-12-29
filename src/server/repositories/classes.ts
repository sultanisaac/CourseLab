import { type ClassSchedule, ClassScheduleSchema } from "@/lib/schemas/catalog";
import { redisKeys } from "../keys";
import { getRedis } from "../redis";
import { ensureDevSeeded } from "../bootstrap";

export async function upsertClass(input: ClassSchedule): Promise<ClassSchedule> {
  const cls = ClassScheduleSchema.parse(input);
  const redis = getRedis();

  await redis.set(redisKeys.classItem(cls.id), cls);
  await redis.set(redisKeys.classSeats(cls.id), cls.seatsTaken);
  await redis.sadd(redisKeys.classesByProgram(cls.programId), cls.id);
  await redis.zadd(redisKeys.classesAll(), {
    score: cls.dayOfWeek * 2400 + Number(cls.startTime.replace(":", "")),
    member: cls.id,
  });

  return cls;
}

export async function getClassById(classId: string): Promise<ClassSchedule | null> {
  await ensureDevSeeded();
  const redis = getRedis();
  const raw = await redis.get(redisKeys.classItem(classId));
  if (!raw) return null;

  const parsed = ClassScheduleSchema.parse(raw);
  const liveSeats = await redis.get<number | string>(redisKeys.classSeats(classId));
  if (liveSeats !== null) {
    parsed.seatsTaken = Number(liveSeats);
  }
  return parsed;
}

export async function getAllClasses(): Promise<ClassSchedule[]> {
  await ensureDevSeeded();
  const redis = getRedis();
  const ids = await redis.zrange(redisKeys.classesAll(), 0, -1);
  if (ids.length === 0) return [];

  const rows = await Promise.all(ids.map((id) => getClassById(id)));
  return rows.filter((row): row is ClassSchedule => row !== null);
}

export async function getClassesByProgram(programId: string): Promise<ClassSchedule[]> {
  await ensureDevSeeded();
  const redis = getRedis();
  const ids = await redis.smembers(redisKeys.classesByProgram(programId));
  if (ids.length === 0) return [];

  const rows = await Promise.all(ids.map((id) => getClassById(id)));
  return rows
    .filter((row): row is ClassSchedule => row !== null)
    .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime));
}
