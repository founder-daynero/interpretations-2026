import { Field, Flash, Input, Save, Section } from "@/components/admin/bits";
import { sendPostcardsNow, sendTestPostcard } from "@/app/admin/actions";
import { senderMissing } from "@/lib/postcard/send";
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
  const cards = await postcardCounts();
  const missing = senderMissing();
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
        intro="Visitors who signed in with email or Google get a postcard of their journey and badges. They go out automatically at 8 PM on each show day and the evening after; visitors without a badge yet stay queued."
      >
        <p className="text-sm">
          {cards.queued} queued · {cards.sent} sent · {cards.failed} failed (retried on the next run)
        </p>
        {missing.length > 0 ? (
          <p className="mt-2 text-sm text-danger">Not set up yet. Missing on Vercel: {missing.join(", ")}.</p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            <form action={sendPostcardsNow}>
              <input type="hidden" name="back" value={`/admin/reports?${qs}`} />
              <Save>Send queued postcards now</Save>
            </form>
            <form action={sendTestPostcard}>
              <input type="hidden" name="back" value={`/admin/reports?${qs}`} />
              <Save>Email me a test postcard</Save>
            </form>
          </div>
        )}
        <p className="mt-2 text-sm">
          The test postcard uses a made-up journey and goes only to your own address.{" "}
          <a href="/postcard/000000000000000000000000" target="_blank" rel="noopener">
            See the sample postcard page
          </a>
          .
        </p>
      </Section>
    </div>
  );
}

async function postcardCounts() {
  const db = await supabaseServer();
  const count = async (q: (b: ReturnType<NonNullable<typeof db>["from"]>) => PromiseLike<{ count: number | null }>) =>
    db ? ((await q(db.from("postcards"))).count ?? 0) : 0;
  const head = { count: "exact", head: true } as const;
  const [queued, sent, failed] = await Promise.all([
    count((t) => t.select("*", head).is("sent_at", null)),
    count((t) => t.select("*", head).not("sent_at", "is", null).is("send_error", null)),
    count((t) => t.select("*", head).is("sent_at", null).not("send_error", "is", null)),
  ]);
  return { queued, sent, failed };
}
