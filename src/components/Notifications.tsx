"use client";
/**
 * In-site notifications: a bell in the header with the list, and a banner when something new arrives.
 * They replace the old Web Push reminders, so nothing needs permission, a service worker or VAPID keys:
 * reminders show while the guide is open, and Add to calendar covers the rest.
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { minutesInZone, formatHHMM } from "@/lib/domain/time";
import type { CampusEvent } from "@/lib/domain/types";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useHydrated, useVisitor } from "@/lib/visitor/hooks";
import {
  collectNotices,
  EMPTY_STORE,
  nextReminderAt,
  unreadCount,
  type Notice,
  type NoticeStore,
} from "@/lib/visitor/notifications";

const KEY = "interp-notices-v1";

// One shared store for the bell and the banner, kept in localStorage so a reload doesn't repeat a notice.
let current: NoticeStore | null = null;
let fresh: Notice | null = null;
const listeners = new Set<() => void>();

function load(): NoticeStore {
  if (current) return current;
  try {
    const raw = localStorage.getItem(KEY);
    current = raw ? { ...EMPTY_STORE, ...(JSON.parse(raw) as NoticeStore) } : EMPTY_STORE;
  } catch {
    current = EMPTY_STORE;
  }
  return current;
}

function save(next: NoticeStore, banner?: Notice | null) {
  current = next;
  if (banner !== undefined) fresh = banner;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode: still works for this visit */
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const useStore = () => useSyncExternalStore(subscribe, load, () => EMPTY_STORE);
const useBanner = () =>
  useSyncExternalStore(
    subscribe,
    () => fresh,
    () => null,
  );

/** Watches the events the visitor added and raises notices. Mount once, in the app shell. */
export function NotificationWatcher() {
  const c = useCatalog();
  const s = useVisitor();
  const hydrated = useHydrated();
  const banner = useBanner();

  // The guide used to register /sw.js for push. Take it off phones that still have it.
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    void navigator.serviceWorker
      .getRegistrations()
      .then((regs) => regs.forEach((r) => void r.unregister()))
      .catch(() => {});
  }, []);

  const check = useCallback(() => {
    const hhmm = (e: CampusEvent) => formatHHMM(minutesInZone(new Date(e.startsAt), c.settings.timeZone));
    const place = (e: CampusEvent) => `${c.buildingName(e.buildingId)}, ${e.room}`;
    const { store, fresh: added } = collectNotices(load(), s.attending, (id) => c.eventById.get(id), place, hhmm);
    const changed = added.length > 0 || JSON.stringify(store.seen) !== JSON.stringify(load().seen);
    if (changed) save(store, added.length ? added[added.length - 1] : undefined);
  }, [c, s.attending]);

  useEffect(() => {
    // Wait for the saved plan to load, or every added event would look new and moves would be missed.
    if (!hydrated) return;
    check();
    // Wake exactly when the next reminder is due, and every minute in case the phone slept.
    const next = nextReminderAt(s.attending, (id) => c.eventById.get(id));
    const wait = next - Date.now();
    const exact = Number.isFinite(next) && wait < 6 * 3600_000 ? setTimeout(check, wait + 500) : undefined;
    const tick = setInterval(check, 60_000);
    const onShow = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onShow);
    return () => {
      clearTimeout(exact);
      clearInterval(tick);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [check, hydrated, s.attending, c]);

  if (!banner) return null;
  const close = () => save(load(), null);
  const markRead = () => save({ ...load(), read: [...new Set([...load().read, banner.id])] }, null);
  return (
    <div
      className="fixed right-4 bottom-[86px] z-[70] w-[min(380px,calc(100%-32px))] rounded-card border border-fixed-ink bg-yellow p-4 text-fixed-ink shadow-[0_8px_30px_#0003] lg:top-[calc(var(--header-h)+12px)] lg:bottom-auto"
      role="status"
      data-testid="notice-banner"
    >
      <p className="eyebrow text-[11px]">{LABEL[banner.kind]}</p>
      <p className="mt-1 font-semibold">{banner.title}</p>
      <p className="mt-0.5 text-[14px]">{banner.body}</p>
      <div className="mt-3 flex gap-4 text-[15px] font-semibold">
        <Link href={banner.href} className="text-fixed-ink underline underline-offset-2" onClick={markRead}>
          {banner.kind === "cancelled" ? "See events" : "Directions"}
        </Link>
        <button className="underline underline-offset-2" onClick={close}>
          OK
        </button>
      </div>
    </div>
  );
}

const LABEL: Record<Notice["kind"], string> = {
  reminder: "Starting soon",
  cancelled: "Cancelled",
  moved: "Changed",
};

/** The bell in the header: how many notices are unread, and the list. */
export function NotificationBell() {
  const store = useStore();
  const { settings } = useCatalog();
  const [open, setOpen] = useState(false);
  const mounted = useHydrated();
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const unread = mounted ? unreadCount(store) : 0;

  const toggle = () => {
    if (!open) save({ ...load(), read: load().items.map((n) => n.id) }, null);
    setOpen((o) => !o);
  };

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !btn.current?.contains(t)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <>
      <button
        ref={btn}
        type="button"
        data-testid="notifications"
        aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
        aria-expanded={open}
        onClick={toggle}
        className="relative grid size-10 flex-none place-items-center rounded-full border border-line text-ink hover:bg-yellow hover:text-fixed-ink md:size-11"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16ZM10 20.5a2 2 0 0 0 4 0" />
        </svg>
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-yellow px-1 text-[11px] font-bold text-fixed-ink ring-2 ring-bg"
          >
            {unread}
          </span>
        )}
      </button>
      {open &&
        mounted &&
        createPortal(
          <div
            ref={panel}
            role="dialog"
            aria-label="Notifications"
            data-testid="notifications-panel"
            className="fixed top-[calc(var(--header-h)+8px)] right-[max(4.5vw,16px)] z-[80] max-h-[min(70vh,520px)] w-[min(380px,calc(100%-32px))] overflow-y-auto rounded-card border border-line bg-bg p-4 text-ink shadow-[0_8px_30px_#0003]"
          >
            <p className="eyebrow text-muted">Notifications</p>
            {store.items.length === 0 ? (
              <p className="mt-2 text-[14px]">
                Nothing yet. Add live events on the{" "}
                <Link href="/live" className="font-semibold underline" onClick={() => setOpen(false)}>
                  Events
                </Link>{" "}
                tab and we&apos;ll remind you here 10 minutes before each one, and tell you if it moves or is cancelled.
              </p>
            ) : (
              <ul className="mt-1">
                {store.items.map((n) => (
                  <li key={n.id} className="border-b border-line py-3 last:border-0">
                    <Link href={n.href} className="block text-ink no-underline" onClick={() => setOpen(false)}>
                      <span className="eyebrow text-[11px] text-muted">
                        {LABEL[n.kind]} ·{" "}
                        {new Date(n.at).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                          timeZone: settings.timeZone,
                        })}
                      </span>
                      <span className="mt-0.5 block font-semibold">{n.title}</span>
                      <span className="block text-[14px] text-muted">{n.body}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
