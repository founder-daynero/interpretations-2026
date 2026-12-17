"use client";
import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Catalog, CampusEvent, Project } from "@/lib/domain/types";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { doorPin } from "@/lib/streetview/doors";
import { buildWalks } from "@/lib/streetview/walks";
import { projectsFor } from "@/lib/domain/exhibitions";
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
  forVisitor = false,
  children,
}: {
  catalog: Catalog & { source: "db" | "seed" };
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

  // Live updates: when organisers change events, rooms, gates or settings, re-fetch the server catalogue.
  // The live connection is held only while the page is on screen: a phone in a pocket or a background
  // tab lets go of it (Supabase caps concurrent Realtime connections per plan, and with the last channel
  // gone the socket closes). Coming back on screen catches up once, then listens again.
  useEffect(() => {
    const db = supabaseBrowser();
    if (!db) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let channel: ReturnType<typeof db.channel> | null = null;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        router.refresh();
        setVersion((v) => v + 1);
      }, 1500);
    };
    const listen = () => {
      if (channel) return;
      channel = db
        .channel("catalog")
        .on("postgres_changes", { event: "*", schema: "public", table: "events" }, refresh)
        .on("postgres_changes", { event: "*", schema: "public", table: "projects" }, refresh)
        .on("postgres_changes", { event: "*", schema: "public", table: "gates" }, refresh)
        .on("postgres_changes", { event: "*", schema: "public", table: "settings" }, refresh)
        .subscribe();
    };
    const stop = () => {
      if (!channel) return;
      void db.removeChannel(channel);
      channel = null;
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        if (!channel) refresh(); // changes made while away
        listen();
      } else stop();
    };
    if (document.visibilityState === "visible") listen();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      clearTimeout(timer);
      stop();
    };
  }, [router]);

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
