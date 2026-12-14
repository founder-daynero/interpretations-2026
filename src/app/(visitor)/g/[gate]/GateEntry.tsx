"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useActions, useHydrated, useVisitor } from "@/lib/visitor/hooks";
import { replacingScreen } from "@/lib/visitor/history";

export function GateEntry({ gate }: { gate: string }) {
  const c = useCatalog();
  const s = useVisitor();
  const hydrated = useHydrated();
  const router = useRouter();
  const { setGate } = useActions();
  // Tolerate how a phone or a printed code might change the link: /g/North, /g/north%20, /g/north/.
  let id = gate;
  try {
    id = decodeURIComponent(gate);
  } catch {
    // A malformed escape: use the link as it is.
  }
  id = id.trim().toLowerCase();
  const known = c.gates.find((g) => g.id === id && g.active);

  useEffect(() => {
    if (!hydrated) return;
    if (known) setGate(known.id);
    replacingScreen();
    router.replace(s.onboarded ? "/" : "/start");
    // Run once per gate visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, gate]);

  return <p className="text-muted">{known ? `Welcome in through the ${known.name}…` : "Opening Interpretations…"}</p>;
}
