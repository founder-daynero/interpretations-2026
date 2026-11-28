import { NextResponse, type NextRequest } from "next/server";
import { sendPendingPostcards, type SendResult } from "@/lib/postcard/send";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Sends queued journey postcards. Called by the Vercel cron in vercel.json (the evening of each show
 * day and the morning after), which sends `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  }
  const total: SendResult[] = [];
  // Up to five batches of 100 per run, stopping early when the queue is empty or a batch fails.
  for (let i = 0; i < 5; i++) {
    const r = await sendPendingPostcards(100);
    total.push(r);
    if (!r.ready || r.failed || r.sent < 100) break;
  }
  return NextResponse.json(total);
}
