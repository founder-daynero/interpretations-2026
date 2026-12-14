"use client";
/**
 * Live-event reminders by Web Push. The phone subscribes once (after the visitor adds an event and allows
 * notifications); /api/push/send then reminds every subscribed phone about the events it attends, about
 * 10 minutes before they start, even with the site closed. Without the VAPID key or Supabase it falls
 * back to asking for plain notifications, which EventReminders shows while the site is open.
 */
import { supabaseBrowser } from "@/lib/supabase/browser";
import { ensureSession } from "./sync";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

export type PushState = "on" | "off" | "denied" | "unsupported" | "needs-home-screen";

const supported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** iPhones and iPads only allow push for a site added to the Home Screen. */
export function needsHomeScreen(): boolean {
  if (typeof window === "undefined") return false;
  const ios =
    /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
  const standalone =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as { standalone?: boolean }).standalone === true;
  return ios && !standalone;
}

export async function pushState(): Promise<PushState> {
  if (!supported()) return needsHomeScreen() ? "needs-home-screen" : "unsupported";
  if (Notification.permission === "denied") return "denied";
  if (!VAPID) return Notification.permission === "granted" ? "on" : "off";
  const reg = await navigator.serviceWorker.getRegistration("/");
  return (await reg?.pushManager.getSubscription()) ? "on" : "off";
}

function urlBase64ToUint8Array(s: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Asks for permission and subscribes this phone. Call from a tap (browsers require it). */
export async function enablePush(): Promise<PushState> {
  if (!supported()) return needsHomeScreen() ? "needs-home-screen" : "unsupported";
  const permission =
    Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
  if (permission !== "granted") return permission === "denied" ? "denied" : "off";
  const db = supabaseBrowser();
  if (!VAPID || !db) return "on";
  try {
    const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    await navigator.serviceWorker.ready;
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VAPID) }));
    const uid = await ensureSession();
    if (!uid) return "off";
    const json = sub.toJSON();
    const { error } = await db
      .from("push_subscriptions")
      .upsert({ endpoint: sub.endpoint, visitor_id: uid, keys: json.keys ?? {} }, { onConflict: "endpoint" });
    if (error) console.warn("push subscribe failed", error.message);
    return error ? "off" : "on";
  } catch (e) {
    console.warn("push subscribe failed", e);
    return "off";
  }
}
