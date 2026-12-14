import { NextResponse, type NextRequest } from "next/server";
import { sendEventReminders } from "@/lib/push/send";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Sends live-event reminders. Called every 5 minutes during the show (see docs/push.md: a Supabase
 * pg_cron job, or any scheduler) with `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  }
  return NextResponse.json(await sendEventReminders());
}
