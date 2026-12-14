import "server-only";
import webpush from "web-push";
import { supabaseAdmin } from "@/lib/supabase/server";

export interface PushResult {
  ready: boolean;
  events: number;
  sent: number;
  gone: number;
  failed: number;
}

/** Remind visitors this many minutes before an event, give or take one sender run. */
const LEAD_FROM_MIN = 4;
const LEAD_TO_MIN = 16;

/**
 * Sends one reminder per phone for each event it attends that starts in the next few minutes. Run every
 * 5 minutes; push_sent makes repeat runs harmless. Phones whose subscription has expired are removed.
 */
export async function sendEventReminders(now = new Date()): Promise<PushResult> {
  const db = supabaseAdmin();
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const result: PushResult = { ready: false, events: 0, sent: 0, gone: 0, failed: 0 };
  if (!db || !pub || !priv) return result;
  result.ready = true;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:hello@example.org", pub, priv);

  const from = new Date(now.getTime() + LEAD_FROM_MIN * 60_000).toISOString();
  const to = new Date(now.getTime() + LEAD_TO_MIN * 60_000).toISOString();
  const { data: events, error } = await db
    .from("events")
    .select("id, title, starts_at, room, building_id")
    .eq("cancelled", false)
    .gte("starts_at", from)
    .lte("starts_at", to);
  if (error) throw new Error(error.message);
  result.events = events?.length ?? 0;

  for (const e of events ?? []) {
    const { data: who } = await db
      .from("event_attendance")
      .select("visitor_id")
      .eq("event_id", e.id)
      .eq("remind", true);
    const visitors = (who ?? []).map((r) => r.visitor_id as string);
    if (!visitors.length) continue;
    const { data: subs } = await db.from("push_subscriptions").select("endpoint, keys").in("visitor_id", visitors);
    const { data: done } = await db.from("push_sent").select("endpoint").eq("event_id", e.id);
    const sentTo = new Set((done ?? []).map((r) => r.endpoint as string));
    const minutes = Math.max(1, Math.round((new Date(e.starts_at).getTime() - now.getTime()) / 60_000));
    const payload = JSON.stringify({
      title: `${e.title} starts in ${minutes} min`,
      body: `${e.building_id}, ${e.room}. Tap for directions.`,
      url: `/map?b=${encodeURIComponent(e.building_id)}`,
      tag: `event-${e.id}`,
    });
    for (const s of subs ?? []) {
      if (sentTo.has(s.endpoint)) continue;
      // Claim it first, so two overlapping runs can't both send.
      const claim = await db.from("push_sent").insert({ event_id: e.id, endpoint: s.endpoint });
      if (claim.error) continue;
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: s.keys as { p256dh: string; auth: string } },
          payload,
          {
            TTL: 600,
          },
        );
        result.sent++;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
          result.gone++;
        } else {
          await db.from("push_sent").delete().eq("event_id", e.id).eq("endpoint", s.endpoint);
          result.failed++;
        }
      }
    }
  }
  return result;
}
