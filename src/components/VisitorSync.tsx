"use client";
import { useEffect } from "react";
import { HAS_SUPABASE } from "@/lib/env";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useHydrated } from "@/lib/visitor/hooks";
import { visitorStore } from "@/lib/visitor/state";
import { fetchCollected, setPostcard } from "@/lib/visitor/sync";

/**
 * Merges badges stored on the visitor's account into this phone (e.g. after signing in on a new phone), and
 * queues the after-show postcard to the account's email on signing in, as the welcome promises, unless the
 * visitor said not to send it.
 */
export function VisitorSync() {
  const c = useCatalog();
  const hydrated = useHydrated();
  useEffect(() => {
    if (!HAS_SUPABASE || !hydrated) return;
    const merge = async () => {
      const ns = await fetchCollected();
      const ids = ns.map((n) => c.byN.get(n)?.id).filter((x): x is string => Boolean(x));
      if (ids.some((id) => !visitorStore.get().collected.includes(id)))
        visitorStore.set((s) => ({
          ...s,
          collected: [...s.collected, ...ids.filter((id) => !s.collected.includes(id))],
        }));
    };
    void merge();
    const queuePostcard = async (email: string | undefined) => {
      const st = visitorStore.get();
      if (!email || st.postcardEmail || st.postcardDeclined) return;
      const saved = await setPostcard();
      if (saved) visitorStore.set((x) => ({ ...x, postcardEmail: saved }));
    };
    const sub = supabaseBrowser()?.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "USER_UPDATED" && event !== "INITIAL_SESSION") return;
      if (event !== "INITIAL_SESSION") void merge();
      const user = session?.user;
      // Deferred: Supabase calls made inside this callback can stall its auth lock.
      if (user && !user.is_anonymous) setTimeout(() => void queuePostcard(user.email), 0);
    });
    return () => sub?.data.subscription.unsubscribe();
  }, [hydrated, c]);
  return null;
}
