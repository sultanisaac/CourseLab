import { NextResponse } from "next/server";
import { getRedis, isUsingInMemoryRedis } from "@/server/redis";
import { getAllClasses, getAllPrograms, getAllStudents } from "@/server/repositories";

export const dynamic = "force-dynamic";

/**
 * Safe health check endpoint verifying live Upstash Redis (or in-memory fallback) connectivity.
 * Never exposes credentials, tokens, or PII.
 */
export async function GET() {
  const startedAt = Date.now();
  try {
    const redis = getRedis();
    const probeKey = "health:probe";
    const probeValue = `ok-${startedAt}`;
    await redis.set(probeKey, probeValue, { ex: 60 });
    const echoed = await redis.get<string>(probeKey);

    const [programs, classes, students] = await Promise.all([
      getAllPrograms(),
      getAllClasses(),
      getAllStudents(),
    ]);

    return NextResponse.json(
      {
        ok: String(echoed) === probeValue,
        storage: isUsingInMemoryRedis() ? "in-memory" : "upstash-redis",
        latencyMs: Date.now() - startedAt,
        counts: {
          programs: programs.length,
          classes: classes.length,
          students: students.length,
        },
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        storage: isUsingInMemoryRedis() ? "in-memory" : "upstash-redis",
        error: error instanceof Error ? error.message : "Redis health check failed",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
