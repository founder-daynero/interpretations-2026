import { Flash, Section } from "@/components/admin/bits";
import { requireStaff } from "@/lib/admin/auth";
import { getCatalog } from "@/lib/catalog";
import { simulateFairness } from "@/lib/domain/fairness";
import { summarise } from "@/lib/domain/fairness";
import { projectsFor } from "@/lib/domain/exhibitions";
import { supabaseServer } from "@/lib/supabase/server";
import { signOut } from "../actions";

export default async function AdminHome({ searchParams }: PageProps<"/admin">) {
  const { msg } = await searchParams;
  const staff = await requireStaff();
  const c = await getCatalog();
  // Each show is its own pool of visitors, so the check runs on Interim's, the one with a project per cluster.
  const pool = projectsFor(c.projects, "interim");
  const balanced = simulateFairness(pool, c.clusters, { visitors: 1000, lambda: c.settings.fairnessLambda });
  const raw = simulateFairness(pool, c.clusters, { visitors: 1000, lambda: 0 });
  const max = Math.max(...Object.values(balanced.counts), ...Object.values(raw.counts));

  // Real journeys today, if any.
  const db = await supabaseServer();
  const live = db
    ? ((await db.rpc("journey_exposure")).data as { project_id: string; journeys: number }[] | null)
    : null;
  const liveCounts = Object.fromEntries(
    c.projects.map((p) => [p.id, Number(live?.find((r) => r.project_id === p.id)?.journeys ?? 0)]),
  );
  const liveTotal = Object.values(liveCounts).reduce((s, v) => s + v, 0);
  const liveReport = liveTotal ? summarise(liveCounts, liveTotal / 7) : null;

  return (
    <div>
      <Flash msg={msg} />
      <Section
        title="Fairness check"
        intro={
          <>
            1,000 simulated visitors with random interests. With balancing (strength {c.settings.fairnessLambda}), every
            project is in {balanced.min} to {balanced.max} journeys, at most {Math.round(balanced.worstDeviation * 100)}
            % from the average (target: within 30%). Matching on interests alone gives {raw.min} to {raw.max}.{" "}
            <b>
              {balanced.pass
                ? "Passes."
                : `Fails for ${balanced.outliers.length} project(s): raise the balance strength in Campus and settings.`}
            </b>
          </>
        }
      >
        <div className="grid gap-1" role="table" aria-label="Journeys per project in the simulation">
          {c.projects.map((p) => (
            <div
              key={p.id}
              role="row"
              className="grid grid-cols-[7.5em_minmax(0,1fr)_3em] items-center gap-2.5 text-[13px] md:grid-cols-[14em_minmax(0,1fr)_3.5em]"
            >
              <span role="cell" className="truncate">
                {p.n}. {p.title}
              </span>
              <div role="cell" className="grid gap-0.5">
                <i
                  className="block h-[7px] rounded bg-blue"
                  style={{ width: `${(balanced.counts[p.id] / max) * 100}%` }}
                />
                <i className="block h-[7px] rounded bg-line" style={{ width: `${(raw.counts[p.id] / max) * 100}%` }} />
              </div>
              <span role="cell" className="text-right tabular-nums">
                {balanced.counts[p.id]}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[13px] text-muted">Solid bars: with balancing. Grey: interests only.</p>
      </Section>
      <Section
        title="Today so far"
        intro={liveTotal ? undefined : "No journeys saved today yet. Real numbers appear here during the show."}
      >
        {liveReport && (
          <p>
            {Math.round(liveTotal / 7)} journeys. Busiest project in {liveReport.max}, quietest in {liveReport.min}
            {liveReport.pass
              ? ", all within 30% of the average."
              : `. ${liveReport.outliers.length} project(s) are outside 30%.`}
          </p>
        )}
      </Section>
      {!staff.demo && (
        <form action={signOut}>
          <button className="min-h-11 rounded-control border-2 font-condensed uppercase tracking-[0.05em] border-blue px-[18px] font-semibold text-blue">
            Log out
          </button>
        </form>
      )}
    </div>
  );
}
