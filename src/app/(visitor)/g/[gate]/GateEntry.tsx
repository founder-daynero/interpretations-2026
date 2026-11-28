"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useActions, useHydrated, useVisitor } from "@/lib/visitor/hooks";

export function GateEntry({ gate }: { gate: string }) {
  const c = useCatalog();
  const s = useVisitor();
  const hydrated = useHydrated();
  const router = useRouter();
  const { setGate } = useActions();
  const known = c.gates.find((g) => g.id === gate && g.active);

  useEffect(() => {
    if (!hydrated) return;
    if (known) setGate(known.id);
    router.replace(s.onboarded ? "/" : "/start");
    // Run once per gate visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, gate]);

  return <p className="text-muted">{known ? `Welcome in through the ${known.name}…` : "Opening Interpretations…"}</p>;
}
