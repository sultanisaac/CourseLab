import { type Branch, BranchSchema } from "@/lib/schemas/catalog";
import { redisKeys } from "../keys";
import { getRedis } from "../redis";
import { ensureDevSeeded } from "../bootstrap";

export async function upsertBranch(input: Branch): Promise<Branch> {
  const branch = BranchSchema.parse(input);
  const redis = getRedis();

  await redis.set(redisKeys.branch(branch.id), branch);
  await redis.sadd(redisKeys.branchesAll(), branch.id);

  return branch;
}

export async function getAllBranches(options?: { activeOnly?: boolean }): Promise<Branch[]> {
  await ensureDevSeeded();
  const redis = getRedis();
  const ids = await redis.smembers(redisKeys.branchesAll());
  if (ids.length === 0) return [];

  const rows = await Promise.all(ids.map((id) => redis.get(redisKeys.branch(id))));
  const parsed = rows
    .filter((row): row is NonNullable<typeof row> => row !== null)
    .map((row) => BranchSchema.parse(row))
    .sort((a, b) => a.slug.localeCompare(b.slug));

  return options?.activeOnly ? parsed.filter((b) => b.active) : parsed;
}
