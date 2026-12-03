"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { floorName } from "@/lib/domain/campus";
import { Mascot } from "@/components/Mascot";
import { ButtonLink } from "@/components/ui";
import type { Stop } from "@/lib/domain/routing";
import { formatHHMM } from "@/lib/domain/time";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useActions, useHydrated, usePlan, useProgress, useVisitor } from "@/lib/visitor/hooks";

/**
 * The home screen: where you are and a way to the map, the next stop as one card (tap to open, tap
 * again or the × to close), and the rest of the journey folded away in an accordion below it.
 */
export function JourneyView() {
  const s = useVisitor();
  const hydrated = useHydrated();
  const router = useRouter();

  useEffect(() => {
    if (hydrated && !s.onboarded) router.replace("/start");
  }, [hydrated, s.onboarded, router]);

  if (!hydrated || !s.onboarded) return <p className="p-5 text-muted">Loading your journey…</p>;
  return (
    <div className="mx-auto flex h-[calc(100dvh-var(--header-h)-var(--tabbar-h))] min-h-[480px] w-full max-w-2xl flex-col">
      <JourneyHere />
      <JourneyPanel />
    </div>
  );
}

/**
 * Where you are, and the way to the map. The map lives in one place, the Map tab, so Journey doesn't show a
 * second copy of it: this is your list of stops, and "See it on the map" shows the route there.
 */
function JourneyHere() {
  const c = useCatalog();
  const { plan, from } = usePlan();
  const next = plan.stops[0];
  const nextId = next?.kind === "project" ? next.project.id : undefined;
  return (
    <div className="flex flex-none items-center gap-2 border-b-2 border-ink bg-black p-2.5" data-testid="journey-here">
      <Link
        href="/map"
        className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-control border-2 border-white px-3 text-[13px] font-semibold text-white no-underline"
        data-testid="here-chip"
      >
        <span className="inline-block size-3 flex-none rounded-full bg-[#e52e82]" aria-hidden />
        <span className="truncate">You are {from.label}</span>
      </Link>
      <Link
        href={nextId ? `/map?to=${nextId}` : "/map"}
        className="flex min-h-11 flex-none items-center gap-2 rounded-control border-2 border-fixed-ink bg-yellow px-3 font-condensed text-[15px] font-semibold tracking-[0.04em] text-fixed-ink uppercase no-underline"
        aria-label={
          next ? `See your route to ${c.byId.get(nextId ?? "")?.title ?? "your next stop"} on the map` : "Open the map"
        }
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
          <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14" />
        </svg>
        See it on the map
      </Link>
    </div>
  );
}

function JourneyPanel() {
  const c = useCatalog();
  const s = useVisitor();
  const { plan } = usePlan();
  const { visitedPicks } = useProgress();
  const [listOpen, setListOpen] = useState(false);
  const next = plan.stops[0];
  const seen = s.picks
    .filter((id) => s.collected.includes(id))
    .map((id) => c.byId.get(id))
    .filter((p) => p !== undefined);
  const messages = [...s.notes, ...plan.dropped.map((d) => `${d.project.title} is off today's route. ${d.reason}`)];

  return (
    <section aria-label="Your journey" className="relative z-10 flex min-h-0 flex-1 flex-col bg-bg">
      <div className="overflow-y-auto overscroll-contain p-3 md:p-4">
        {next ? <NextCard stop={next} /> : <DoneCard />}

        <button
          className="mt-3 flex min-h-12 w-full items-center gap-3 rounded-card border-2 border-ink px-3 text-left"
          aria-expanded={listOpen}
          aria-controls="journey-list"
          onClick={() => setListOpen((o) => !o)}
        >
          <span className="font-condensed text-[17px] font-semibold tracking-[0.05em] uppercase">
            Your full journey
          </span>
          <span className="flex flex-1 gap-1" aria-hidden>
            {s.picks.map((id, i) => (
              <i key={id} className={`h-2 flex-1 rounded-control ${i < visitedPicks ? "bg-blue" : "bg-line"}`} />
            ))}
          </span>
          <span className="text-sm whitespace-nowrap text-muted">
            {visitedPicks}/{s.picks.length}
          </span>
          <Chevron open={listOpen} />
        </button>

        <div id="journey-list" hidden={!listOpen} className="pt-1">
          {messages.map((n) => (
            <p key={n} className="mt-2 border-l-4 border-fixed-ink bg-coral px-3 py-2 text-sm text-fixed-ink">
              {n}
            </p>
          ))}
          <ol data-testid="timeline">
            {plan.stops.map((st, i) => (
              <li key={st.kind === "project" ? st.project.id : st.event.id} className="border-b border-line">
                {st.kind === "project" ? (
                  <Link
                    href={`/projects/${st.project.n}`}
                    className="flex items-center gap-3 py-2.5 text-ink no-underline"
                  >
                    <StopNumber n={i + 1} current={i === 0} />
                    <Mascot project={st.project} size={40} className="flex-none" />
                    <span className="min-w-0">
                      <b className="block truncate font-condensed text-[17px] leading-tight font-semibold uppercase">
                        {st.project.title}
                      </b>
                      <span className="block truncate text-sm text-muted">{c.buildingName(st.project.buildingId)}</span>
                    </span>
                  </Link>
                ) : (
                  <Link href="/live" className="flex items-center gap-3 py-2.5 text-ink no-underline">
                    <StopNumber n={i + 1} current={i === 0} />
                    <span className="grid size-10 flex-none place-items-center bg-coral font-display text-sm text-fixed-ink">
                      {formatHHMM(st.arrive)}
                    </span>
                    <span className="min-w-0">
                      <b className="block truncate font-condensed text-[17px] leading-tight font-semibold uppercase">
                        {st.event.title}
                      </b>
                      <span className="block truncate text-sm text-muted">
                        Live event, {c.buildingName(st.event.buildingId)}
                        {st.late ? ". You may be a few minutes late" : ""}
                      </span>
                    </span>
                  </Link>
                )}
              </li>
            ))}
            {seen.map((p) => (
              <li key={p.id} className="border-b border-line opacity-55">
                <Link href={`/projects/${p.n}`} className="flex items-center gap-3 py-2.5 text-ink no-underline">
                  <span className="grid size-8 flex-none place-items-center text-lg" aria-label="Seen">
                    ✓
                  </span>
                  <Mascot project={p} size={40} className="flex-none" />
                  <b className="truncate font-condensed text-[17px] leading-tight font-semibold uppercase">{p.title}</b>
                </Link>
              </li>
            ))}
          </ol>
          <div className="mt-3 flex flex-wrap gap-2">
            <ButtonLink variant="ghost" href="/start?step=interests" className="min-h-10 flex-1">
              Change interests
            </ButtonLink>
            <ButtonLink variant="ghost" href="/projects" className="min-h-10 flex-1">
              All {c.projects.length} projects
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}

/** The next stop, small by default. Tap it to see where it is and what to do; tap again to close. */
function NextCard({ stop }: { stop: Stop }) {
  const c = useCatalog();
  const s = useVisitor();
  const { from } = usePlan();
  const { visitedPicks } = useProgress();
  const { setHere } = useActions();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);

  const project = stop.kind === "project" ? stop.project : null;
  const buildingId = project ? project.buildingId : stop.kind === "event" ? stop.event.buildingId : "";
  const atStop = from.source === "chosen" && from.buildingId === buildingId;
  const why = project ? s.why[project.id] : undefined;

  return (
    <div className="rounded-card border-2 border-fixed-ink bg-coral text-fixed-ink" data-testid="next-stop">
      <button
        className="flex w-full items-center gap-3 p-3 text-left"
        aria-expanded={open}
        aria-controls="next-stop-more"
        onClick={() => setOpen((o) => !o)}
      >
        {project ? (
          <Mascot project={project} size={64} className="flex-none" />
        ) : (
          <span className="grid size-16 flex-none place-items-center bg-fixed-ink font-display text-xl text-yellow">
            {formatHHMM(stop.arrive)}
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="eyebrow block">
            {project
              ? `Next · stop ${visitedPicks + 1} of ${s.picks.length}`
              : `Next · live at ${formatHHMM(stop.arrive)}`}
          </span>
          <span className="block font-display text-[26px] leading-[0.95]">
            {project ? project.title : stop.kind === "event" ? stop.event.title : ""}
          </span>
          <span className={`mt-0.5 text-[15px] leading-snug ${open ? "block" : "line-clamp-1"}`}>
            {project ? project.oneLiner : stop.kind === "event" ? stop.event.description : ""}
          </span>
        </span>
        <span className="sr-only">{open ? "Close" : "More"}</span>
        <Chevron open={open} />
      </button>
      <div id="next-stop-more" hidden={!open} className="border-t-2 border-fixed-ink px-3 pt-2.5 pb-3">
        <p className="text-sm">
          {project
            ? `Project ${project.n}, ${c.buildingName(project.buildingId)}${project.roomConfirmed ? `, room ${project.room}` : ""}${project.roomConfirmed ? `, ${floorName(project.floor)}` : ""}.`
            : stop.kind === "event"
              ? `${c.buildingName(stop.event.buildingId)}, ${stop.event.room}.`
              : ""}
        </p>
        <p className="mt-1 flex flex-wrap gap-1">
          {(why?.kind === "match"
            ? why.clusters.map((k) => c.clusters.find((x) => x.id === k)?.name ?? k)
            : why?.kind === "discovery"
              ? ["Discovery pick"]
              : why?.kind === "event"
                ? ["Next to your event"]
                : why?.kind === "balance"
                  ? ["Quieter right now"]
                  : []
          ).map((label) => (
            <span
              key={label}
              className="border border-fixed-ink px-2 py-0.5 font-condensed text-[13px] font-semibold tracking-[0.04em] uppercase"
            >
              {label}
            </span>
          ))}
        </p>
        {project && c.zones.some((z) => z.buildingId === project.buildingId) && (
          <p className="mt-2 text-sm">Tricky to find. The map has a street view that walks you there.</p>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <ButtonLink variant="dark" className="min-h-10 px-2" href={project ? `/map?to=${project.id}` : "/map"}>
            Show on map
          </ButtonLink>
          {project ? (
            <ButtonLink
              variant="dark"
              className="min-h-10 !bg-transparent px-2 !text-fixed-ink"
              href={`/projects/${project.n}`}
            >
              About it
            </ButtonLink>
          ) : (
            <ButtonLink variant="dark" className="min-h-10 !bg-transparent px-2 !text-fixed-ink" href="/live">
              Live events
            </ButtonLink>
          )}
        </div>
        {project &&
          (atStop ? (
            <p className="mt-2.5 text-sm font-semibold">
              You&apos;re here. Tap the badge at the back of the room to collect it.
            </p>
          ) : (
            <button
              className="mt-2 min-h-10 w-full font-condensed text-[15px] font-semibold tracking-[0.05em] uppercase underline"
              onClick={() => setHere(buildingId)}
            >
              I&apos;m at this stop
            </button>
          ))}
      </div>
    </div>
  );
}

function DoneCard() {
  const c = useCatalog();
  const s = useVisitor();
  return (
    <div className="rounded-card border-2 border-fixed-ink bg-coral p-4 text-fixed-ink">
      <p className="eyebrow">Journey complete</p>
      <h2 className="my-1 text-[34px]">You saw every stop</h2>
      <p className="text-[15px]">
        Your badge is in the scrapbook. {c.projects.length - s.collected.length} more projects to explore.
      </p>
      <ButtonLink variant="dark" href="/scrapbook" className="mt-3 min-h-10">
        Open scrapbook
      </ButtonLink>
    </div>
  );
}

function StopNumber({ n, current }: { n: number; current: boolean }) {
  return (
    <span
      className={`grid size-8 flex-none place-items-center font-display text-lg ${current ? "bg-yellow text-fixed-ink" : "border-2 border-ink"}`}
    >
      {n}
    </span>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`size-6 flex-none transition-transform ${open ? "rotate-180" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      aria-hidden
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
