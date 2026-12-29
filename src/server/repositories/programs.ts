import {
  type CoursePackage,
  PackageSchema,
  type Program,
  type ProgramCategory,
  ProgramSchema,
} from "@/lib/schemas/catalog";
import { redisKeys } from "../keys";
import { getRedis } from "../redis";
import { ensureDevSeeded } from "../bootstrap";

export async function upsertProgram(input: Program): Promise<Program> {
  const program = ProgramSchema.parse(input);
  const redis = getRedis();

  await redis.set(redisKeys.program(program.id), program);
  await redis.set(redisKeys.programBySlug(program.slug), program.id);
  await redis.zadd(redisKeys.programsAll(), {
    score: program.sortOrder,
    member: program.id,
  });

  return program;
}

export async function getProgramById(id: string): Promise<Program | null> {
  await ensureDevSeeded();
  const raw = await getRedis().get(redisKeys.program(id));
  if (!raw) return null;
  return ProgramSchema.parse(raw);
}

export async function getProgramBySlug(slug: string): Promise<Program | null> {
  await ensureDevSeeded();
  const redis = getRedis();
  const id = await redis.get<string>(redisKeys.programBySlug(slug));
  if (!id) return null;
  return getProgramById(id);
}

export async function getAllPrograms(options?: { activeOnly?: boolean }): Promise<Program[]> {
  await ensureDevSeeded();
  const redis = getRedis();
  const ids = await redis.zrange(redisKeys.programsAll(), 0, -1);
  if (ids.length === 0) return [];

  const rows = await Promise.all(ids.map((id) => redis.get(redisKeys.program(id))));
  const parsed = rows
    .filter((row): row is NonNullable<typeof row> => row !== null)
    .map((row) => ProgramSchema.parse(row))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return options?.activeOnly ? parsed.filter((p) => p.active) : parsed;
}

export async function getProgramsByCategory(
  category: ProgramCategory,
  options?: { activeOnly?: boolean },
): Promise<Program[]> {
  const all = await getAllPrograms(options);
  return all.filter((program) => program.category === category);
}

export async function upsertPackage(input: CoursePackage): Promise<CoursePackage> {
  const pkg = PackageSchema.parse(input);
  const redis = getRedis();

  await redis.set(redisKeys.package(pkg.id), pkg);
  await redis.zadd(redisKeys.packagesAll(), {
    score: pkg.priceMonthly,
    member: pkg.id,
  });
  await redis.sadd(redisKeys.packagesByProgram(pkg.programId), pkg.id);

  return pkg;
}

export async function getAllPackages(options?: { activeOnly?: boolean }): Promise<CoursePackage[]> {
  await ensureDevSeeded();
  const redis = getRedis();
  const ids = await redis.zrange(redisKeys.packagesAll(), 0, -1);
  if (ids.length === 0) return [];

  const rows = await Promise.all(ids.map((id) => redis.get(redisKeys.package(id))));
  const parsed = rows
    .filter((row): row is NonNullable<typeof row> => row !== null)
    .map((row) => PackageSchema.parse(row));

  return options?.activeOnly ? parsed.filter((p) => p.active) : parsed;
}

export async function getPackagesByProgram(programId: string): Promise<CoursePackage[]> {
  await ensureDevSeeded();
  const redis = getRedis();
  const ids = await redis.smembers(redisKeys.packagesByProgram(programId));
  if (ids.length === 0) return [];

  const rows = await Promise.all(ids.map((id) => redis.get(redisKeys.package(id))));
  return rows
    .filter((row): row is NonNullable<typeof row> => row !== null)
    .map((row) => PackageSchema.parse(row))
    .filter((pkg) => pkg.active)
    .sort((a, b) => a.priceMonthly - b.priceMonthly);
}
