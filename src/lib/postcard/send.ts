import "server-only";
import { SITE_URL } from "@/lib/env";
import { supabaseAdmin } from "@/lib/supabase/server";
import { buildPostcard } from "./data";
import { buildPostcardEmail } from "./email";
import { MAIL_CONFIGURED, sendBatch, type Mail } from "./mailer";

export interface SendResult {
  ready: boolean;
  /** What's missing when not ready. */
  missing: string[];
  sent: number;
  /** Visitors who haven't collected a badge yet; they stay queued. */
  waiting: number;
  duplicates: number;
  failed: number;
  error?: string;
}

export function senderMissing(): string[] {
  const missing: string[] = [];
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) missing.push("SUPABASE_SERVICE_ROLE_KEY");
  if (!process.env.RESEND_API_KEY) missing.push("RESEND_API_KEY");
  if (!process.env.POSTCARD_FROM) missing.push("POSTCARD_FROM");
  return missing;
}

/**
 * Emails every queued postcard whose visitor collected at least one badge, up to `limit` per run.
 * Safeguards: one postcard per address (a second visitor with the same address is marked as a
 * duplicate), and nothing goes out for visitors without a badge, which needs a tap on a tag at the
 * show, so the form can't be used to send mail to random addresses.
 */
export async function sendPendingPostcards(limit = 100): Promise<SendResult> {
  const missing = senderMissing();
  const result: SendResult = { ready: missing.length === 0, missing, sent: 0, waiting: 0, duplicates: 0, failed: 0 };
  const db = supabaseAdmin();
  if (!db || !MAIL_CONFIGURED()) return result;

  const { data: queued, error } = await db
    .from("postcards")
    .select("visitor_id, email, token, consented_at")
    .is("sent_at", null)
    .order("consented_at")
    .limit(500);
  if (error) return { ...result, error: error.message };
  if (!queued?.length) return result;

  const ids = queued.map((q) => q.visitor_id);
  const { data: scans } = await db.from("badge_scans").select("visitor_id").in("visitor_id", ids);
  const withBadges = new Set((scans ?? []).map((s: { visitor_id: string }) => s.visitor_id));
  const emails = [...new Set(queued.map((q) => q.email))];
  const { data: done } = await db.from("postcards").select("email").in("email", emails).not("sent_at", "is", null);
  const seen = new Set((done ?? []).map((r: { email: string }) => r.email));

  const batch: { visitorId: string; mail: Mail }[] = [];
  const now = new Date().toISOString();
  for (const q of queued) {
    if (batch.length >= limit) break;
    if (!withBadges.has(q.visitor_id)) {
      result.waiting++;
      continue;
    }
    if (seen.has(q.email)) {
      await db
        .from("postcards")
        .update({ sent_at: now, send_error: "duplicate address" })
        .eq("visitor_id", q.visitor_id);
      result.duplicates++;
      continue;
    }
    const card = await buildPostcard(q);
    if (!card) continue;
    seen.add(q.email);
    batch.push({ visitorId: q.visitor_id, mail: { to: q.email, ...buildPostcardEmail(card, SITE_URL) } });
  }

  const ids2 = batch.map((b) => b.visitorId);
  const r = await sendBatch(batch.map((b) => b.mail));
  if (r.ok) {
    if (ids2.length) await db.from("postcards").update({ sent_at: now, send_error: null }).in("visitor_id", ids2);
    result.sent = ids2.length;
  } else {
    if (ids2.length) await db.from("postcards").update({ send_error: r.error }).in("visitor_id", ids2);
    result.failed = ids2.length;
    result.error = r.error;
  }
  return result;
}
