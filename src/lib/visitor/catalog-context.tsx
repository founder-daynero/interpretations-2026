"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import type { Catalog, CampusEvent, Project } from "@/lib/domain/types";
import { doorPin } from "@/lib/streetview/doors";
import { buildWalks } from "@/lib/streetview/walks";
import { projectsFor } from "@/lib/domain/exhibitions";
import { useLiveUpdates } from "./live-updates";
import { visitorStore } from "./state";

export interface ClientCatalog extends Catalog {
  source: "db" | "seed";
  byId: Map<string, Project>;
  byN: Map<number, Project>;
  eventById: Map<string, CampusEvent>;
  buildingName: (id: string) => string;
}

const Ctx = createContext<ClientCatalog | null>(null);

export function CatalogProvider({
  catalog,
  catalogVersion,
  forVisitor = false,
  children,
}: {
  catalog: Catalog & { source: "db" | "seed" };
  /** The catalogue's fingerprint when the page was made, so the first check can tell if it changed since. */
  catalogVersion?: string;
  /**
   * In the visitor app, `projects` holds only the show the visitor picked (Interim until they pick),
   * so lists, counts, the map and routes stay within one show. `byId` and `byN` still find every
   * project, so a shared link or an earlier badge from another show keeps working.
   */
  forVisitor?: boolean;
  children: ReactNode;
}) {
  const exhibition = useSyncExternalStore(
    visitorStore.subscribe,
    () => (forVisitor ? visitorStore.get().exhibition : null),
    () => null,
  );
  const router = useRouter();
  const [version, setVersion] = useState(0);

  // Live updates: when organisers change events, rooms, gates or settings, re-fetch the server catalogue
  // (see live-updates.ts: a once-a-minute check by default, or Supabase Realtime).
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const refresh = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      router.refresh();
      setVersion((v) => v + 1);
    }, 1500);
  }, [router]);
  useEffect(() => () => clearTimeout(timer.current), []);
  useLiveUpdates(refresh, catalogVersion);

  const value = useMemo<ClientCatalog>(() => {
    void version;
    const names = new Map(catalog.buildings.map((b) => [b.id, b.name]));
    // A confirmed room whose door was read off the footage routes to that door, pinned or not.
    const walks = buildWalks(catalog.buildings, catalog.settings.metresPerUnit);
    const all = catalog.projects.map((p) => (p.roomPin ? p : { ...p, roomPin: doorPin(p, walks) }));
    const projects = forVisitor ? projectsFor(all, exhibition ?? "interim") : all;
    return {
      ...catalog,
      projects,
      byId: new Map(all.map((p) => [p.id, p])),
      byN: new Map(all.map((p) => [p.n, p])),
      eventById: new Map(catalog.events.map((e) => [e.id, e])),
      buildingName: (id) => names.get(id) ?? id,
    };
  }, [catalog, version, forVisitor, exhibition]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCatalog(): ClientCatalog {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCatalog outside CatalogProvider");
  return c;
}
