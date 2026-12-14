"use client";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Catalog, CampusEvent, Project } from "@/lib/domain/types";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { doorPin } from "@/lib/streetview/doors";
import { buildWalks } from "@/lib/streetview/walks";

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
  children,
}: {
  catalog: Catalog & { source: "db" | "seed" };
  children: ReactNode;
}) {
  const router = useRouter();
  const [version, setVersion] = useState(0);

  // Live updates: when organisers change events, rooms, gates or settings, re-fetch the server catalogue.
  useEffect(() => {
    const db = supabaseBrowser();
    if (!db) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        router.refresh();
        setVersion((v) => v + 1);
      }, 1500);
    };
    const channel = db
      .channel("catalog")
      .on("postgres_changes", { event: "*", schema: "public", table: "events" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "projects" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "gates" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "settings" }, refresh)
      .subscribe();
    return () => {
      clearTimeout(timer);
      db.removeChannel(channel);
    };
  }, [router]);

  const value = useMemo<ClientCatalog>(() => {
    void version;
    const names = new Map(catalog.buildings.map((b) => [b.id, b.name]));
    // A confirmed room whose door was read off the footage routes to that door, pinned or not.
    const walks = buildWalks(catalog.buildings, catalog.settings.metresPerUnit);
    const projects = catalog.projects.map((p) => (p.roomPin ? p : { ...p, roomPin: doorPin(p, walks) }));
    return {
      ...catalog,
      projects,
      byId: new Map(projects.map((p) => [p.id, p])),
      byN: new Map(projects.map((p) => [p.n, p])),
      eventById: new Map(catalog.events.map((e) => [e.id, e])),
      buildingName: (id) => names.get(id) ?? id,
    };
  }, [catalog, version]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCatalog(): ClientCatalog {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCatalog outside CatalogProvider");
  return c;
}
