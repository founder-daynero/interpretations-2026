"use client";
import { useEffect } from "react";
import { HAS_SUPABASE } from "@/lib/env";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useHydrated } from "@/lib/visitor/hooks";
import { visitorStore } from "@/lib/visitor/state";
import { fetchCollected } from "@/lib/visitor/sync";

/**
 * Merges badges stored on the visitor's account into this phone (e.g. after signing in on a new phone).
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
    const sub = supabaseBrowser()?.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "USER_UPDATED") void merge();
    });
    return () => sub?.data.subscription.unsubscribe();
  }, [hydrated, c]);
  return null;
}
