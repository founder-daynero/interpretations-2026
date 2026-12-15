"use client";
import { useEffect, useState } from "react";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useVisitor } from "@/lib/visitor/hooks";

/**
 * In-app reminder 10 minutes before each attended event, plus a system notification when the
 * visitor allowed them. Works while the site is open; the calendar file covers the rest.
 */
export function EventReminders() {
  const c = useCatalog();
  const s = useVisitor();
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const timers = s.attending.flatMap((id) => {
      const e = c.eventById.get(id);
      if (!e || e.cancelled) return [];
      const ms = new Date(e.startsAt).getTime() - 10 * 60_000 - Date.now();
      if (ms <= 0 || ms > 24 * 3600_000) return [];
      return [
        setTimeout(() => {
          const text = `${e.title} starts in 10 minutes, ${c.buildingName(e.buildingId)}, ${e.room}.`;
          setToast(text);
          try {
            if (Notification.permission === "granted")
              new Notification("Interpretations", { body: text, tag: `event-${e.id}` });
          } catch {
            /* not supported */
          }
        }, ms),
      ];
    });
    return () => timers.forEach(clearTimeout);
  }, [s.attending, c]);

  if (!toast) return null;
  return (
    <div
      className="fixed right-4 bottom-[76px] z-[70] w-[min(380px,calc(100%-32px))] rounded-card bg-ink p-4 text-[15px] text-bg lg:bottom-4"
      role="status"
    >
      {toast}
      <button className="ml-3 font-semibold underline" onClick={() => setToast(null)}>
        OK
      </button>
    </div>
  );
}
