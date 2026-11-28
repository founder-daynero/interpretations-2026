import { Field, Input, Save, Section } from "@/components/admin/bits";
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
  return (
    <div>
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
        {r.error && <p className="mt-2 text-[#c0262d]">{r.error}</p>}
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
    </div>
  );
}
