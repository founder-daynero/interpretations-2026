"use client";
import { useRouter } from "next/navigation";
import { CampusMap2D } from "@/components/CampusMap2D";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { usePlan } from "@/lib/visitor/hooks";

export function MapView() {
  const c = useCatalog();
  const router = useRouter();
  const { plan } = usePlan();
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-[clamp(32px,4.4vw,48px)] font-extrabold">Campus map</h1>
        <p className="text-sm text-muted">{plan.stops.length} stops to go. Coral is your route; stop 1 is filled in.</p>
      </div>
      <div className="overflow-hidden rounded-[20px]">
        <CampusMap2D onSelectProject={(id) => router.push(`/projects/${c.byId.get(id)?.n}`)} />
      </div>
    </div>
  );
}
