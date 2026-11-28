import { NextResponse, type NextRequest } from "next/server";
import { getStaff } from "@/lib/admin/auth";
import { loadReports, toCsv } from "@/lib/admin/reports";

const valid = (d: string | null, fallback: string) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : fallback);

export async function GET(req: NextRequest) {
  const staff = await getStaff();
  if (!staff || staff.role !== "admin") return new NextResponse("Forbidden", { status: 403 });
  const sp = req.nextUrl.searchParams;
  const from = valid(sp.get("from"), "2026-12-12");
  const to = valid(sp.get("to"), "2026-12-19");
  const kind = sp.get("kind") === "gates" ? "gates" : "projects";
  const r = await loadReports(from, to);
  const body = toCsv((kind === "gates" ? r.gates : r.projects) as unknown as Record<string, unknown>[]);
  return new NextResponse(body, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="interpretations-${kind}-${from}-to-${to}.csv"`,
    },
  });
}
