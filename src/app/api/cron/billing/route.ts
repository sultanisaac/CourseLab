import { NextResponse } from "next/server";
import { safeEqual } from "@/server/auth/tokens";
import { runMonthlyBillingCycle } from "@/server/services/billing";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 500 });
  }

  const authHeader = request.headers.get("authorization") ?? "";
  if (!safeEqual(authHeader, `Bearer ${cronSecret}`)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const summary = await runMonthlyBillingCycle();
  return NextResponse.json({ ok: true, ...summary });
}
