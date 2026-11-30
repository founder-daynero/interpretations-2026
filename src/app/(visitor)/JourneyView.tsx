"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { CampusMap2D } from "@/components/CampusMap2D";
import { ButtonLink, Card, Chip } from "@/components/ui";
import { walkMinutes, projectPosition, buildingPoint } from "@/lib/domain/campus";
import { formatHHMM } from "@/lib/domain/time";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useHydrated, usePlan, useProgress, useVisitor } from "@/lib/visitor/hooks";

export function JourneyView() {
  const c = useCatalog();
  const s = useVisitor();
  const hydrated = useHydrated();
  const router = useRouter();
  const { plan, from, live } = usePlan();
  const { visitedPicks } = useProgress();

  useEffect(() => {
    if (hydrated && !s.onboarded) router.replace("/start");
  }, [hydrated, s.onboarded, router]);

  if (!hydrated || !s.onboarded) return <p className="text-muted">Loading your journey…</p>;

  const next = plan.stops[0];
  const zoneFor = (b: string) => c.zones.find((z) => z.buildingId === b);
  const whyChips = (id: string) => {
    const w = s.why[id];
    if (!w) return null;
    if (w.kind === "discovery") return <Chip tone="discovery">Discovery pick</Chip>;
    if (w.kind === "event") return <Chip tone="event">Next to your event</Chip>;
    if (w.kind === "balance") return <Chip>Quieter right now</Chip>;
    return w.clusters.map((k) => <Chip key={k}>{c.clusters.find((x) => x.id === k)?.name ?? k}</Chip>);
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
      <div className="lg:sticky lg:top-[84px]">
        <div className="overflow-hidden rounded-card border-2 border-ink">
          <CampusMap2D onSelectProject={(id) => router.push(`/projects/${c.byId.get(id)?.n}`)} />
        </div>
        <p className="mt-2 text-sm text-muted">
          Turn and zoom the 3D campus on the <Link href="/map">Map</Link> tab.
        </p>
      </div>
      <div className="grid gap-4">
        {!next && (
          <div className="relative isolate overflow-hidden rounded-card border-2 border-fixed-ink bg-coral p-[22px] text-fixed-ink">
            <div
              aria-hidden
              className="brand-lines absolute -top-1/3 -right-1/3 -z-10 h-[170%] w-[110%] rotate-12 text-fixed-ink opacity-25"
            />
            <p className="eyebrow">Journey complete</p>
            <h2 className="my-2 text-[clamp(34px,6vw,48px)]">You saw all seven</h2>
            <p>
              Your Journey&apos;s end badge is in the scrapbook. Keep exploring the other{" "}
              {c.projects.length - s.collected.length} projects.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <ButtonLink variant="dark" href="/scrapbook">
                Open scrapbook
              </ButtonLink>
            </div>
          </div>
        )}
        {next?.kind === "event" && (
          <div className="relative isolate overflow-hidden rounded-card border-2 border-fixed-ink bg-coral p-[22px] text-fixed-ink">
            <div
              aria-hidden
              className="brand-lines absolute -top-1/3 -right-1/3 -z-10 h-[170%] w-[110%] rotate-12 text-fixed-ink opacity-25"
            />
            <p className="eyebrow">Next up, live at {formatHHMM(next.arrive)}</p>
            <h2 className="my-2 text-[clamp(34px,6vw,48px)]">{next.event.title}</h2>
            <p>{next.event.description}</p>
            <p className="mt-1.5 text-sm opacity-80">
              {c.buildingName(next.event.buildingId)}, {next.event.room}.{" "}
              {walkMinutes(from, buildingPoint(next.event.buildingId, c.buildings), c.buildings, c.settings)} min walk.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <ButtonLink variant="dark" href="/map">
                Show on map
              </ButtonLink>
            </div>
          </div>
        )}
        {next?.kind === "project" && (
          <div
            className="relative isolate overflow-hidden rounded-card border-2 border-fixed-ink bg-coral p-[22px] text-fixed-ink"
            data-testid="next-stop"
          >
            <div
              aria-hidden
              className="brand-lines absolute -top-1/3 -right-1/3 -z-10 h-[170%] w-[110%] rotate-12 text-fixed-ink opacity-25"
            />
            <p className="eyebrow">
              Next up, stop {visitedPicks + 1} of {s.picks.length}
            </p>
            <h2 className="my-2 text-[clamp(34px,6vw,48px)]">{next.project.title}</h2>
            <p>{next.project.oneLiner}</p>
            <p className="mt-1.5 text-sm opacity-80">
              Project {next.project.n},{" "}
              {next.project.roomConfirmed ? `room ${next.project.room}` : c.buildingName(next.project.buildingId)}
              {next.project.floor > 0 ? `, floor ${next.project.floor}` : ""}.{" "}
              {walkMinutes(from, projectPosition(next.project, c), c.buildings, c.settings)} min walk
              {live ? `, there by about ${formatHHMM(next.arrive)}` : ""}.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <ButtonLink variant="dark" href={`/map?to=${next.project.id}`}>
                Walk me there
              </ButtonLink>
              <ButtonLink
                variant="dark"
                className="!bg-transparent !text-fixed-ink"
                href={`/projects/${next.project.n}`}
              >
                About this project
              </ButtonLink>
            </div>
            {zoneFor(next.project.buildingId) && (
              <p className="mt-2.5 text-sm">
                This one is in a confusing part of campus. The map has a 360° walk-through of the way in.
              </p>
            )}
          </div>
        )}
        <Card>
          <div className="flex items-baseline justify-between">
            <h3 className="font-display text-2xl uppercase">Your journey</h3>
            <span className="text-sm text-muted">
              {visitedPicks} of {s.picks.length} visited
            </span>
          </div>
          <div className="mt-2.5 mb-1 grid grid-cols-7 gap-1" aria-hidden>
            {s.picks.map((id, i) => (
              <i key={id} className={`h-2.5 rounded-control ${i < visitedPicks ? "bg-blue" : "bg-line"}`} />
            ))}
          </div>
          {s.notes.map((n) => (
            <p
              key={n}
              className="mt-3 rounded-none border-l-4 border-fixed-ink bg-coral px-3 py-2 text-[15px] text-fixed-ink"
            >
              {n}
            </p>
          ))}
          {plan.dropped.map((d) => (
            <p
              key={d.project.id}
              className="mt-3 rounded-none border-l-4 border-fixed-ink bg-coral px-3 py-2 text-[15px] text-fixed-ink"
            >
              {d.project.title} is off today&apos;s route. {d.reason}
            </p>
          ))}
          <ol className="mt-2" data-testid="timeline">
            {plan.stops.map((st) => (
              <li
                key={st.kind === "project" ? st.project.id : st.event.id}
                className="grid grid-cols-[4.2em_minmax(0,1fr)] gap-3 border-t border-line py-3"
              >
                <span className="font-display text-xl font-extrabold whitespace-nowrap">{formatHHMM(st.arrive)}</span>
                {st.kind === "project" ? (
                  <div>
                    <Link
                      className="font-condensed text-[19px] leading-tight font-semibold text-ink uppercase no-underline"
                      href={`/projects/${st.project.n}`}
                    >
                      {st.project.title}
                    </Link>
                    <p className="text-sm text-muted">
                      {st.project.oneLiner} {c.buildingName(st.project.buildingId)}
                      {st.project.roomConfirmed ? `, room ${st.project.room}` : ""}.
                    </p>
                    {whyChips(st.project.id)}
                  </div>
                ) : (
                  <div>
                    <Link
                      className="font-condensed text-[19px] leading-tight font-semibold text-ink uppercase no-underline"
                      href="/live"
                    >
                      {st.event.title}
                    </Link>
                    <p className="text-sm text-muted">
                      {c.buildingName(st.event.buildingId)}, {st.event.room}.
                      {st.late ? " You may arrive a few minutes late." : ""}
                    </p>
                    <Chip tone="event">Live event</Chip>
                  </div>
                )}
              </li>
            ))}
            {s.picks
              .filter((id) => s.collected.includes(id))
              .map((id) => c.byId.get(id))
              .filter((p) => p !== undefined)
              .map((p) => (
                <li
                  key={p.id}
                  className="grid grid-cols-[4.2em_minmax(0,1fr)] gap-3 border-t border-line py-3 opacity-55"
                >
                  <span className="text-[15px] font-semibold">Seen</span>
                  <div>
                    <Link
                      className="font-condensed text-[19px] leading-tight font-semibold text-ink uppercase no-underline"
                      href={`/projects/${p.n}`}
                    >
                      {p.title}
                    </Link>
                    <p className="text-sm text-muted">Project {p.n}, badge collected</p>
                  </div>
                </li>
              ))}
          </ol>
          <div className="mt-3 flex flex-wrap gap-2">
            <ButtonLink variant="ghost" href="/start">
              Retake interests
            </ButtonLink>
            <ButtonLink variant="ghost" href="/projects">
              All {c.projects.length} projects
            </ButtonLink>
          </div>
        </Card>
      </div>
    </div>
  );
}
