import "server-only";
import { supabaseServer } from "@/lib/supabase/server";

export interface ProjectReportRow {
  n: number;
  title: string;
  journeys: number;
  badges: number;
  shares: number;
}
export interface GateReportRow {
  gate_id: string;
  scans: number;
  visitors: number;
}

export async function loadReports(from: string, to: string) {
  const db = await supabaseServer();
  if (!db) return { projects: [] as ProjectReportRow[], gates: [] as GateReportRow[], error: null as string | null };
  const [p, g] = await Promise.all([
    db.rpc("project_report", { p_from: from, p_to: to }),
    db.rpc("gate_report", { p_from: from, p_to: to }),
  ]);
  return {
    projects: ((p.data ?? []) as ProjectReportRow[]).map((r) => ({
      ...r,
      journeys: Number(r.journeys),
      badges: Number(r.badges),
      shares: Number(r.shares),
    })),
    gates: ((g.data ?? []) as GateReportRow[]).map((r) => ({
      ...r,
      scans: Number(r.scans),
      visitors: Number(r.visitors),
    })),
    error: p.error?.message ?? g.error?.message ?? null,
  };
}

const cell = (v: unknown) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
export const toCsv = (rows: Record<string, unknown>[]) =>
  rows.length
    ? [Object.keys(rows[0]).join(","), ...rows.map((r) => Object.values(r).map(cell).join(","))].join("\n") + "\n"
    : "";
