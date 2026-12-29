import {
  type PlacementQuiz,
  PlacementQuizSchema,
  type PlacementSubmission,
  PlacementSubmissionSchema,
} from "@/lib/schemas/booking";
import { ensureDevSeeded } from "../bootstrap";
import { redisKeys } from "../keys";
import { getRedis } from "../redis";

export async function upsertPlacementQuiz(input: PlacementQuiz): Promise<PlacementQuiz> {
  const quiz = PlacementQuizSchema.parse({
    ...input,
    languageSlug: input.languageSlug.trim().toLowerCase(),
  });
  await getRedis().set(redisKeys.placementQuiz(quiz.languageSlug), quiz);
  return quiz;
}

export async function getPlacementQuiz(languageSlug: string): Promise<PlacementQuiz | null> {
  await ensureDevSeeded();
  const raw = await getRedis().get(redisKeys.placementQuiz(languageSlug));
  if (!raw) return null;
  return PlacementQuizSchema.parse(raw);
}

export async function createPlacementSubmission(
  input: PlacementSubmission,
): Promise<PlacementSubmission> {
  const submission = PlacementSubmissionSchema.parse(input);
  const redis = getRedis();
  await redis.set(redisKeys.placementSubmission(submission.id), submission);
  await redis.zadd(redisKeys.placementSubmissionsAll(), {
    score: -submission.createdAt,
    member: submission.id,
  });
  return submission;
}

export async function getAllPlacementSubmissions(): Promise<PlacementSubmission[]> {
  const redis = getRedis();
  const ids = await redis.zrange(redisKeys.placementSubmissionsAll(), 0, -1);
  if (ids.length === 0) return [];
  const rows = await Promise.all(ids.map((id) => redis.get(redisKeys.placementSubmission(id))));
  return rows
    .filter((row): row is NonNullable<typeof row> => row !== null)
    .map((row) => PlacementSubmissionSchema.parse(row))
    .sort((a, b) => b.createdAt - a.createdAt);
}
