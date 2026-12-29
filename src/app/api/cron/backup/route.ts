import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { generateSanitizedRedisBackup } from "@/server/services/backup";

export const dynamic = "force-dynamic";

function isAuthorizedCron(request: Request): boolean {
  const expected = process.env.CRON_SECRET;
  if (!expected) {
    return process.env.NODE_ENV !== "production";
  }
  const authHeader = request.headers.get("authorization") ?? "";
  const candidate = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  const expectedBuf = Buffer.from(expected, "utf8");
  const candidateBuf = Buffer.from(candidate, "utf8");
  if (expectedBuf.length !== candidateBuf.length) {
    return false;
  }
  return timingSafeEqual(expectedBuf, candidateBuf);
}

async function handleBackup(request: Request) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json(
      { ok: false, error: { code: "UNAUTHORIZED", message: "Invalid cron secret." } },
      { status: 401 },
    );
  }

  const snapshot = await generateSanitizedRedisBackup();
  return NextResponse.json({
    ok: true,
    data: snapshot.metadata,
  });
}

export async function GET(request: Request) {
  return handleBackup(request);
}

export async function POST(request: Request) {
  return handleBackup(request);
}
