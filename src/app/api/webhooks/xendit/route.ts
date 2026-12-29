import { NextResponse } from "next/server";
import { processXenditWebhook } from "@/server/services/billing";

export async function POST(request: Request) {
  const callbackToken = request.headers.get("x-callback-token");

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: "INVALID_JSON", message: "Malformed JSON body" } },
      { status: 400 },
    );
  }

  const result = await processXenditWebhook(rawBody, callbackToken);
  return NextResponse.json(result.body, { status: result.httpStatus });
}
