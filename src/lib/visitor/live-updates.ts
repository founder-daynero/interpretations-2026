"use client";
import { useEffect } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";

/**
 * How open pages learn that organisers changed events, rooms, gates or settings.
 *
 * "poll" (the default): about once a minute, while the page is on screen, ask this site for the
 * catalogue's fingerprint (/catalog-version, served from the server's 30-second cache) and refresh only
 * when it changed. Uses no Supabase Realtime connections, so it can't hit the Free plan's cap of 200.
 * The team dashboard already tells organisers "Visitors see it within a minute."
 *
 * "realtime" (NEXT_PUBLIC_LIVE_UPDATES=realtime): a Supabase Realtime channel, held only while the page
 * is on screen. Changes show within seconds, but every visible phone holds one connection.
 */
export const LIVE_UPDATES = process.env.NEXT_PUBLIC_LIVE_UPDATES === "realtime" ? "realtime" : "poll";

const POLL_MS = 60_000;
/** Hidden this long before letting go of the Realtime connection, so a quick glance at a notification doesn't reconnect. */
const HIDE_GRACE_MS = 8_000;

export function useLiveUpdates(onChange: () => void, version?: string) {
  useEffect(() => {
    if (LIVE_UPDATES === "realtime") return realtime(onChange);
    return poll(onChange, version);
  }, [onChange, version]);
}

function visible() {
  return document.visibilityState === "visible";
}

function poll(onChange: () => void, version?: string): () => void {
  let known = version ?? null;
  let timer: ReturnType<typeof setInterval> | undefined;
  let lastCheck = Date.now();
  let stopped = false;
  const check = async () => {
    lastCheck = Date.now();
    try {
      const r = await fetch("/catalog-version", { cache: "no-store" });
      if (!r.ok || stopped) return;
      const { v } = (await r.json()) as { v?: string };
      if (!v || stopped) return;
      if (known !== null && v !== known) onChange();
      known = v;
    } catch {
      // Offline: try again next time.
    }
  };
  const start = () => {
    clearInterval(timer);
    timer = setInterval(check, POLL_MS);
  };
  const onVisibility = () => {
    if (visible()) {
      if (Date.now() - lastCheck >= POLL_MS) void check();
      start();
    } else clearInterval(timer);
  };
  if (visible()) start();
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    stopped = true;
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

function realtime(onChange: () => void): () => void {
  const db = supabaseBrowser();
  if (!db) return () => {};
  type Channel = ReturnType<typeof db.channel>;
  let channel: Channel | null = null;
  // removeChannel is async, and db.channel("catalog") hands back a channel that is still leaving if one
  // exists. Every join waits for the last leave to finish, so a quick hide-and-show never reuses it.
  let leaving: Promise<unknown> = Promise.resolve();
  let graceTimer: ReturnType<typeof setTimeout> | undefined;
  let wanted = false;
  let missed = false;

  const join = () => {
    wanted = true;
    void leaving.then(() => {
      if (!wanted || channel) return;
      if (missed) onChange(); // changes made while we weren't listening
      missed = false;
      channel = db
        .channel("catalog")
        .on("postgres_changes", { event: "*", schema: "public", table: "events" }, onChange)
        .on("postgres_changes", { event: "*", schema: "public", table: "projects" }, onChange)
        .on("postgres_changes", { event: "*", schema: "public", table: "gates" }, onChange)
        .on("postgres_changes", { event: "*", schema: "public", table: "settings" }, onChange)
        .subscribe();
    });
  };
  const leave = () => {
    wanted = false;
    if (!channel) return;
    const c = channel;
    channel = null;
    missed = true;
    // Close the websocket too once no channel is left: an open socket counts as a connection even
    // with no channel on it. The next join opens it again.
    leaving = leaving
      .then(() => db.removeChannel(c))
      .then(() => (db.getChannels().length === 0 && !wanted ? db.realtime.disconnect() : undefined))
      .catch(() => {});
  };
  const onVisibility = () => {
    clearTimeout(graceTimer);
    if (visible()) join();
    else graceTimer = setTimeout(leave, HIDE_GRACE_MS);
  };
  if (visible()) join();
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    clearTimeout(graceTimer);
    document.removeEventListener("visibilitychange", onVisibility);
    leave();
  };
}
