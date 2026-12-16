import { Field, Flash, Input, Save, Section } from "@/components/admin/bits";
import { supabaseServer } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/admin/auth";
import { loadReports } from "@/lib/admin/reports";

export const metadata = { title: "Reports" };

const valid = (d: unknown, fallback: string) => (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : fallback);

export default async function Reports({ searchParams }: PageProps<"/admin/reports">) {
  await requireAdmin();
  const sp = await searchParams;
  const from = valid(sp.from, "2026-12-12");
  const to = valid(sp.to, "2026-12-19");
  const r = await loadReports(from, to);
  const qs = `from=${from}&to=${to}`;
  const cards = await postcardCount();
  return (
    <div>
      <Flash msg={sp.msg} />
      <Section title="Dates">
        <form className="flex flex-wrap items-end gap-3">
          <Field label="From">
            <Input type="date" name="from" defaultValue={from} />
          </Field>
          <Field label="To">
            <Input type="date" name="to" defaultValue={to} />
          </Field>
          <Save>Show</Save>
        </form>
        {r.error && <p className="mt-2 text-danger">{r.error}</p>}
      </Section>
      <Section title="Gate entries">
        <a className="text-sm font-semibold" href={`/admin/reports/csv?kind=gates&${qs}`}>
          Download CSV
        </a>
        <table className="mt-2 w-full text-left text-sm">
          <thead>
            <tr className="text-muted">
              <th className="py-1">Gate</th>
              <th>Scans</th>
              <th>Visitors</th>
            </tr>
          </thead>
          <tbody>
            {r.gates.map((g) => (
              <tr key={g.gate_id} className="border-t border-line">
                <td className="py-1">{g.gate_id}</td>
                <td>{g.scans}</td>
                <td>{g.visitors}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
      <Section title="Projects">
        <a className="text-sm font-semibold" href={`/admin/reports/csv?kind=projects&${qs}`}>
          Download CSV
        </a>
        <div className="overflow-x-auto">
          <table className="mt-2 w-full text-left text-sm">
            <thead>
              <tr className="text-muted">
                <th className="py-1">Project</th>
                <th>Journeys</th>
                <th>Badges</th>
                <th>Poster shares</th>
              </tr>
            </thead>
            <tbody>
              {r.projects.map((p) => (
                <tr key={p.n} className="border-t border-line">
                  <td className="py-1">
                    {p.n}. {p.title}
                  </td>
                  <td>{p.journeys}</td>
                  <td>{p.badges}</td>
                  <td>{p.shares}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      <Section
        title="Journey postcards"
        intro="Visitors open their postcard on the site at the end of their journey, or from the scrapbook, and share it themselves. Nothing is emailed."
      >
        <p className="text-sm">
          {cards} postcard{cards === 1 ? "" : "s"} opened so far.{" "}
          <a href="/postcard/000000000000000000000000" target="_blank" rel="noopener">
            See the sample postcard
          </a>
          .
        </p>
      </Section>
    </div>
  );
}

/** How many visitors have opened their postcard (each gets a row the first time). */
async function postcardCount() {
  const db = await supabaseServer();
  if (!db) return 0;
  const { count } = await db.from("postcards").select("*", { count: "exact", head: true });
  return count ?? 0;
}
