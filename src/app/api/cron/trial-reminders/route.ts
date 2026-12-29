import { NextResponse } from "next/server";
import { safeEqual } from "@/server/auth/tokens";
import { dispatchTrialReminders } from "@/server/services/booking";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 500 });
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${cronSecret}`;
  if (!safeEqual(authHeader, expected)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const summary = await dispatchTrialReminders();
  return NextResponse.json({ ok: true, ...summary });
}
