"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Logo } from "@/components/Brand";
import { EXHIBITION_BY_ID, isExhibition } from "@/lib/domain/exhibitions";
import { HAS_SUPABASE } from "@/lib/env";
import { HELP_COLOURS } from "@/lib/help-colours";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { ensureSession, type HelpColour } from "@/lib/visitor/sync";

interface HelpRow {
  id: string;
  code: string;
  colour: HelpColour;
  name: string | null;
  exhibition: string | null;
  page: string;
  created_at: string;
  handled_at: string | null;
  handled_by: string | null;
}

/** Calls a crew function, starting this phone's anonymous session first. Throws with the server's message. */
async function call<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const db = supabaseBrowser();
  if (!db) throw new Error("The help desk needs the live database.");
  if (!(await ensureSession())) throw new Error("Couldn't start a session. Check the connection and try again.");
  const { data, error } = await db.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

/** The screen the visitor asked from, in words. */
function where(page: string) {
  if (page === "/" || page === "") return "My plan";
  if (page.startsWith("/start")) return "the welcome";
  if (page.startsWith("/map")) return "the map";
  const project = page.match(/^\/projects\/(\d+)/);
  if (project) return `project ${project[1]}`;
  if (page.startsWith("/projects")) return "projects";
  if (page.startsWith("/live")) return "events";
  if (page.startsWith("/postcard")) return "their postcard";
  return page;
}

const ago = (iso: string, now: number) => {
  const min = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000));
  return min === 0 ? "just now" : min === 1 ? "1 min ago" : `${min} min ago`;
};

/** A short two-tone chime from the phone itself, so no sound file has to load. */
function chime(ctx: AudioContext | null) {
  if (!ctx) return;
  const t = ctx.currentTime;
  for (const [i, f] of [880, 1320, 880, 1320].entries()) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t + i * 0.22);
    g.gain.exponentialRampToValueAtTime(0.4, t + i * 0.22 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.22 + 0.2);
    o.connect(g).connect(ctx.destination);
    o.start(t + i * 0.22);
    o.stop(t + i * 0.22 + 0.21);
  }
}

export function CrewDesk() {
  // null while checking whether this phone is already unlocked.
  // Demo builds have no database, so they go straight to the code form, which says so.
  const [unlocked, setUnlocked] = useState<boolean | null>(HAS_SUPABASE ? null : false);
  const [rows, setRows] = useState<HelpRow[]>([]);
  const [error, setError] = useState<string | null>(HAS_SUPABASE ? null : "The help desk needs the live database.");
  const [now, setNow] = useState(() => Date.now());
  const [alerts, setAlerts] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const seen = useRef<Set<string> | null>(null);
  const wake = useRef<{ release: () => Promise<void> } | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await call<HelpRow[]>("help_queue");
      setUnlocked(true);
      setError(null);
      setNow(Date.now());
      setRows(data);
      // Ring for any open request this phone hasn't seen yet (not for the ones already there when it opened).
      const open = data.filter((r) => !r.handled_at);
      const fresh = seen.current ? open.filter((r) => !seen.current!.has(r.id)) : [];
      seen.current = new Set([...(seen.current ?? []), ...open.map((r) => r.id)]);
      if (fresh.length) {
        chime(audio.current);
        navigator.vibrate?.([300, 120, 300, 120, 300]);
        if ("Notification" in window && Notification.permission === "granted") {
          for (const r of fresh)
            new Notification(`Help needed · ${r.code} ${HELP_COLOURS[r.colour].name}`, {
              body: `A visitor needs help at the reception${r.name ? `: ${r.name}` : ""}.`,
              tag: r.id,
            });
        }
      }
      document.title = open.length ? `(${open.length}) Help needed · Crew` : "Crew help desk";
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (/crew only/.test(msg)) setUnlocked(false);
      else setError(msg);
    }
  }, []);

  // First look as soon as the page opens: unlocked already, or ask for the crew code.
  useEffect(() => {
    if (!HAS_SUPABASE) return;
    const first = setTimeout(() => void load(), 0);
    return () => clearTimeout(first);
  }, [load]);

  // Every 5 seconds while unlocked, and straight away when the phone comes back to this tab.
  useEffect(() => {
    if (!unlocked) return;
    const timer = setInterval(() => void load(), 5000);
    const onShow = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", onShow);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [unlocked, load]);

  /** Sound needs a tap before a browser will play it; notifications and keeping the screen on are asked for here too. */
  const turnOnAlerts = async () => {
    audio.current ??= new AudioContext();
    await audio.current.resume();
    chime(audio.current);
    if ("Notification" in window && Notification.permission === "default") await Notification.requestPermission();
    try {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> };
      };
      wake.current = (await nav.wakeLock?.request("screen")) ?? null;
    } catch {
      // No wake lock: the screen may sleep, and the phone still rings when it's woken.
    }
    setAlerts(true);
  };

  const handle = async (id: string) => {
    setRows((rs) =>
      rs.map((r) => (r.id === id ? { ...r, handled_at: new Date().toISOString(), handled_by: "you" } : r)),
    );
    try {
      await call("handle_help", { p_id: id });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    void load();
  };

  const signOut = async () => {
    try {
      await call("crew_lock");
    } catch {
      // Signed out or not, this phone stops showing the queue.
    }
    await wake.current?.release().catch(() => {});
    setUnlocked(false);
    setRows([]);
    seen.current = null;
  };

  const open = rows.filter((r) => !r.handled_at);
  const done = rows.filter((r) => r.handled_at);

  return (
    <div className="min-h-dvh bg-fixed-ink text-white">
      <div className="mx-auto flex max-w-[720px] flex-col gap-5 px-4 py-5">
        <header className="flex items-center gap-3">
          <Logo tone="dark" className="w-[104px]" />
          <h1 className="mr-auto text-[34px] leading-none">Crew help desk</h1>
          {unlocked && (
            <button type="button" onClick={() => void signOut()} className="min-h-11 text-[14px] underline">
              Sign out
            </button>
          )}
        </header>

        {unlocked === null && <p className="text-[#b3b3b3]">Checking this phone…</p>}
        {unlocked === false && <CodeForm onUnlocked={() => void load()} disabled={!HAS_SUPABASE} />}
        {error && (
          <p role="alert" className="rounded-card border-2 border-[#E52E82] px-4 py-3">
            {error}
          </p>
        )}

        {unlocked && (
          <>
            {!alerts && (
              <button
                type="button"
                onClick={() => void turnOnAlerts()}
                data-testid="turn-on-alerts"
                className="min-h-14 rounded-control border-2 border-yellow bg-yellow px-4 font-condensed text-[19px] font-bold tracking-[0.05em] text-fixed-ink uppercase"
              >
                Tap to turn on sound and alerts
              </button>
            )}
            <p className="text-[15px] text-[#b3b3b3]">
              Keep this page open at the reception. It rings when a visitor taps Help. Their phone shows the same code
              and colour: look for it held up in the crowd.
            </p>
            <section aria-label="Waiting for help" aria-live="polite" className="flex flex-col gap-3">
              <h2 className="font-condensed text-[18px] font-semibold tracking-[0.08em] text-yellow uppercase">
                Waiting · {open.length}
              </h2>
              {open.length === 0 && <p className="text-[17px]">Nobody is waiting. All good.</p>}
              {open.map((r) => {
                const c = HELP_COLOURS[r.colour];
                const show = isExhibition(r.exhibition) ? EXHIBITION_BY_ID.get(r.exhibition)?.name : null;
                return (
                  <article
                    key={r.id}
                    data-testid="help-request"
                    className="flex items-center gap-4 rounded-card border-2 border-white bg-[#171717] p-3"
                  >
                    <div
                      className="flex w-[124px] flex-none flex-col items-center rounded-control py-2"
                      style={{ background: c.bg, color: c.ink }}
                    >
                      <span className="font-display text-[56px] leading-none tracking-[0.05em]">{r.code}</span>
                      <span className="mt-1 font-condensed text-[14px] font-bold tracking-[0.1em] uppercase">
                        {c.name}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[18px] font-semibold">{r.name ?? "A visitor"}</p>
                      <p className="text-[14px] text-[#b3b3b3]">
                        {ago(r.created_at, now)}
                        {show ? ` · ${show}` : ""} · asked from {where(r.page)}
                      </p>
                      <button
                        type="button"
                        onClick={() => void handle(r.id)}
                        className="mt-2 min-h-11 rounded-control border-2 border-yellow px-4 font-condensed text-[16px] font-bold tracking-[0.05em] text-yellow uppercase"
                      >
                        Found them · done
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>
            {done.length > 0 && (
              <section aria-label="Helped in the last hour" className="flex flex-col gap-1.5">
                <h2 className="font-condensed text-[16px] font-semibold tracking-[0.08em] text-[#b3b3b3] uppercase">
                  Helped in the last hour
                </h2>
                {done.map((r) => (
                  <p key={r.id} className="text-[14px] text-[#b3b3b3]">
                    {r.code} {HELP_COLOURS[r.colour].name} · {ago(r.created_at, now)} ·{" "}
                    {r.handled_by === "visitor (cancelled)" ? "cancelled by the visitor" : "helped"}
                  </p>
                ))}
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** The crew code: one shared code from the organisers unlocks this phone until the show ends. */
function CodeForm({ onUnlocked, disabled }: { onUnlocked: () => void; disabled: boolean }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const ok = await call<boolean>("crew_unlock", { p_code: code });
      if (ok) onUnlocked();
      else setMsg("That code isn't right. Check it with the organisers.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err));
    }
    setBusy(false);
  };
  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-3 rounded-card border-2 border-white p-4">
      <label htmlFor="crew-code" className="text-[18px] font-semibold">
        Crew code
      </label>
      <p className="text-[15px] text-[#b3b3b3]">The organisers sent it to the crew. It works until the show ends.</p>
      <input
        id="crew-code"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        className="min-h-12 rounded-control border-2 border-white bg-transparent px-3 font-condensed text-[24px] tracking-[0.1em] uppercase outline-none focus:border-yellow"
      />
      {msg && (
        <p role="alert" className="text-[15px] text-[#ff8fbf]">
          {msg}
        </p>
      )}
      <button
        type="submit"
        disabled={busy || disabled || !code.trim()}
        className="min-h-12 rounded-control border-2 border-yellow bg-yellow font-condensed text-[18px] font-bold tracking-[0.05em] text-fixed-ink uppercase disabled:opacity-50"
      >
        {busy ? "Checking…" : "Open the help desk"}
      </button>
    </form>
  );
}
