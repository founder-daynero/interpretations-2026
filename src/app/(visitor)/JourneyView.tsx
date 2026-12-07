"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { floorName } from "@/lib/domain/campus";
import { ButtonLink } from "@/components/ui";
import type { Stop } from "@/lib/domain/routing";
import { formatHHMM } from "@/lib/domain/time";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useActions, useBadgesOn, useHydrated, usePlan, useProgress, useVisitor } from "@/lib/visitor/hooks";

/**
 * The home screen: where you are and a way to the map, the next stop as one card with its actions
 * always showing (tap it for the details), and the rest of the journey listed below it.
 */
export function JourneyView() {
  const s = useVisitor();
  const hydrated = useHydrated();
  const router = useRouter();

  useEffect(() => {
    if (hydrated && !s.onboarded) router.replace("/start");
  }, [hydrated, s.onboarded, router]);

  if (!hydrated || !s.onboarded) return <p className="p-5 text-muted">Loading your plan…</p>;
  return (
    <div className="mx-auto flex h-[calc(100dvh-var(--header-h)-var(--tabbar-h))] min-h-[480px] w-full max-w-2xl flex-col">
      <JourneyHere />
      <JourneyPanel />
    </div>
  );
}

/**
 * Where you are, and the way to the map. The map lives in one place, the Map tab, so Journey doesn't show a
 * second copy of it: this is your list of stops, and "Show on map" shows the route there.
 */
function JourneyHere() {
  const { from } = usePlan();
  return (
    <div className="flex flex-none items-center gap-2 border-b border-line bg-bg p-2.5" data-testid="journey-here">
      <Link
        href="/map?here=1"
        className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-full border border-line px-3 text-[13px] font-semibold text-ink no-underline"
        data-testid="here-chip"
      >
        <span className="inline-block size-3 flex-none rounded-full bg-[#e52e82]" aria-hidden />
        <span className="truncate">You are {from.label}</span>
        <span className="ml-auto flex-none underline">Change</span>
      </Link>
    </div>
  );
}

function JourneyPanel() {
  const c = useCatalog();
  const s = useVisitor();
  const { plan } = usePlan();
  const { visitedPicks } = useProgress();
  const next = plan.stops[0];
  const seen = s.picks
    .filter((id) => s.collected.includes(id))
    .map((id) => c.byId.get(id))
    .filter((p) => p !== undefined);
  const messages = [...s.notes, ...plan.dropped.map((d) => `${d.project.title} is off today's route. ${d.reason}`)];

  return (
    <section aria-label="My plan" className="relative z-10 flex min-h-0 flex-1 flex-col gap-3 bg-bg p-3 md:p-4">
      {/* Where you're heading now stays pinned on top; the journey scrolls in its own box below it. */}
      <div className="flex-none">{next ? <StopCarousel stops={plan.stops} /> : <DoneCard />}</div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-card border border-line">
        <div className="flex flex-none items-center gap-3 border-b border-line px-3 py-2.5">
          <h2 className="font-condensed text-[17px] font-semibold tracking-[0.05em] uppercase">Your journey</h2>
          <span className="flex flex-1 gap-1" aria-hidden>
            {s.picks.map((id, i) => (
              <i key={id} className={`h-2 flex-1 rounded-control ${i < visitedPicks ? "bg-blue" : "bg-line"}`} />
            ))}
          </span>
          <span className="text-sm whitespace-nowrap text-muted">
            {visitedPicks} of {s.picks.length} seen
          </span>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3" data-testid="journey-scroll">
          {messages.map((n) => (
            <p key={n} className="mt-2 border-l-4 border-fixed-ink bg-coral px-3 py-2 text-sm text-fixed-ink">
              {n}
            </p>
          ))}
          <ol data-testid="timeline" className="pt-3">
            {seen.map((p) => (
              <li key={p.id} className="relative flex gap-3 opacity-55">
                <span className="relative flex w-8 flex-none flex-col items-center">
                  <span
                    className="grid size-8 flex-none place-items-center border border-line bg-bg text-lg"
                    aria-label="Seen"
                  >
                    ✓
                  </span>
                  <i aria-hidden className="w-1 flex-1 bg-line" />
                </span>
                <Link href={`/projects/${p.n}`} className="min-w-0 flex-1 pt-1 pb-4 text-ink no-underline">
                  <b className="block truncate font-condensed text-[17px] leading-tight font-semibold uppercase">
                    {p.title}
                  </b>
                </Link>
              </li>
            ))}
            {plan.stops.map((st, i) => {
              const last = i === plan.stops.length - 1;
              const title = st.kind === "project" ? st.project.title : st.event.title;
              const where =
                st.kind === "project"
                  ? `${c.buildingName(st.project.buildingId)}, ${floorName(st.project.floor)}`
                  : `Live event, ${c.buildingName(st.event.buildingId)}${st.late ? ". You may be a few minutes late" : ""}`;
              return (
                <li key={st.kind === "project" ? st.project.id : st.event.id} className="relative flex gap-3">
                  {/* The path: a yellow line from each stop to the next, the same yellow as the map route. */}
                  <span className="relative flex w-8 flex-none flex-col items-center">
                    <StopNumber n={visitedPicks + i + 1} current={i === 0} />
                    {!last && <i aria-hidden className="w-1 flex-1 bg-yellow" />}
                  </span>
                  <Link
                    href={st.kind === "project" ? `/projects/${st.project.n}` : "/live"}
                    className="min-w-0 flex-1 pt-0.5 pb-4 text-ink no-underline"
                  >
                    <span className="eyebrow block text-[11px] text-muted">
                      {i === 0 ? "Now · " : ""}
                      {st.walk > 0 ? `${st.walk} min walk · ` : ""}around {formatHHMM(st.arrive)}
                    </span>
                    <b className="block font-condensed text-[19px] leading-tight font-semibold uppercase">{title}</b>
                    <span className="block text-sm text-muted">{where}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <div className="flex flex-none flex-wrap gap-2">
        <ButtonLink variant="ghost" href="/start?step=interests" className="min-h-11 flex-1">
          Change my interests
        </ButtonLink>
        <ButtonLink variant="ghost" href="/projects" className="min-h-11 flex-1">
          See all {c.projects.length} projects
        </ButtonLink>
      </div>
      <BadgeSwitch />
    </section>
  );
}

/** The next stop, small by default. Tap it to see where it is and what to do; tap again to close. */
/**
 * The top box swipes sideways through every stop still to come: the first card is where you're heading,
 * the rest peek in from the right so you can look ahead without leaving the page.
 */
const stopKey = (st: Stop) => (st.kind === "project" ? st.project.id : st.kind === "event" ? st.event.id : "x");

function StopCarousel({ stops }: { stops: Stop[] }) {
  const { visitedPicks } = useProgress();
  const track = useRef<HTMLOListElement>(null);
  const [at, setAt] = useState(0);
  let projectsBefore = 0;
  const numbered = stops.map((st) => {
    const n = visitedPicks + projectsBefore + 1;
    if (st.kind === "project") projectsBefore++;
    return n;
  });
  const go = (i: number) => {
    const li = track.current?.children[i] as HTMLElement | undefined;
    const first = track.current?.children[0] as HTMLElement | undefined;
    if (li && first && track.current)
      track.current.scrollTo({ left: li.offsetLeft - first.offsetLeft, behavior: "smooth" });
  };
  return (
    <div>
      <ol
        ref={track}
        className="-mx-3 flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain scroll-px-3 px-3 [scrollbar-width:none] md:-mx-4 md:scroll-px-4 md:px-4"
        data-testid="stop-carousel"
        aria-label="Stops still to come"
        onScroll={(e) => {
          const el = e.currentTarget;
          const w = (el.children[0] as HTMLElement | undefined)?.offsetWidth ?? 1;
          setAt(Math.round(el.scrollLeft / (w + 8)));
        }}
      >
        {stops.map((st, i) => (
          <li key={stopKey(st) + i} className={`flex-none snap-start ${stops.length > 1 ? "w-[88%]" : "w-full"}`}>
            <NextCard stop={st} n={numbered[i]} first={i === 0} />
          </li>
        ))}
      </ol>
      {stops.length > 1 && (
        <div className="mt-2 flex items-center justify-center gap-1.5" role="group" aria-label="Pick a stop">
          {stops.map((st, i) => (
            <button
              key={stopKey(st) + i}
              aria-label={`Stop ${numbered[i]}`}
              aria-current={i === at ? "true" : undefined}
              onClick={() => go(i)}
              className="grid h-6 place-items-center px-0.5"
            >
              <i className={`block h-1.5 rounded-full transition-all ${i === at ? "w-5 bg-ink" : "w-1.5 bg-line"}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function NextCard({ stop, n, first }: { stop: Stop; n: number; first: boolean }) {
  const c = useCatalog();
  const s = useVisitor();
  const { from } = usePlan();
  const { setHere } = useActions();
  const badges = useBadgesOn();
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
    <div
      className={`h-full rounded-card border border-fixed-ink text-fixed-ink ${first ? "bg-coral" : "bg-[#fdf6a8]"}`}
      data-testid={first ? "next-stop" : "later-stop"}
    >
      <button
        className="flex w-full items-center gap-3 p-3 text-left"
        aria-expanded={open}
        aria-controls={`stop-more-${stopKey(stop)}`}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="grid size-14 flex-none place-items-center bg-fixed-ink font-display text-[26px] text-yellow">
          {project ? n : formatHHMM(stop.arrive)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="eyebrow block">
            {project
              ? `${first ? "Heading to" : `Then · around ${formatHHMM(stop.arrive)}`} · stop ${n} of ${s.picks.length}`
              : `${first ? "Next" : "Then"} · live at ${formatHHMM(stop.arrive)}`}
          </span>
          <span className="block font-display text-[26px] leading-[0.95]">
            {project ? project.title : stop.kind === "event" ? stop.event.title : ""}
          </span>
          <span className={`mt-0.5 text-[15px] leading-snug ${open ? "block" : "line-clamp-1"}`}>
            {project ? project.oneLiner : stop.kind === "event" ? stop.event.description : ""}
          </span>
        </span>
        <span className="text-sm font-semibold whitespace-nowrap underline">{open ? "Less" : "Details"}</span>
      </button>
      <div id={`stop-more-${stopKey(stop)}`} hidden={!open} className="border-t border-fixed-ink px-3 pt-2.5 pb-3">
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
      </div>
      <div className="px-3 pb-3">
        <div className="grid grid-cols-2 gap-2">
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
              All events
            </ButtonLink>
          )}
        </div>
        {project &&
          (atStop ? (
            <p className="mt-2.5 text-sm font-semibold">
              {badges ? "You’re here. Tap the badge at the back of the room to collect it." : "You’re here. Enjoy it."}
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

/**
 * Badges are a side game. Students start with it on; parents and industry visitors only see this one
 * line, so it never competes with finding the next project.
 */
function BadgeSwitch() {
  const on = useBadgesOn();
  const hydrated = useHydrated();
  const { setBadges } = useActions();
  if (!hydrated) return null;
  return (
    <label className="flex flex-none cursor-pointer items-center gap-3 rounded-card border border-line px-3 py-2 text-[14px]">
      <span className="min-w-0 flex-1">
        <strong>Collect badges as you go</strong>
        <span className="block text-[13px] text-muted">A tap-your-phone game at each project. Optional.</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        data-testid="badge-switch"
        className="peer sr-only"
        checked={on}
        onChange={(e) => setBadges(e.target.checked)}
      />
      <span
        aria-hidden
        className="relative h-7 w-12 flex-none rounded-full bg-line transition-colors peer-checked:bg-yellow peer-focus-visible:outline-2 after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-bg after:shadow after:transition-transform peer-checked:after:translate-x-5"
      />
    </label>
  );
}

function DoneCard() {
  const c = useCatalog();
  const s = useVisitor();
  const badges = useBadgesOn();
  if (!badges)
    return (
      <div className="rounded-card border border-fixed-ink bg-coral p-4 text-fixed-ink">
        <p className="eyebrow">Plan complete</p>
        <h2 className="my-1 text-[34px]">You saw every stop</h2>
        <p className="text-[15px]">There are more projects across the campus if you have time.</p>
        <ButtonLink variant="dark" href="/projects" className="mt-3 min-h-10">
          See all projects
        </ButtonLink>
      </div>
    );
  return (
    <div className="rounded-card border border-fixed-ink bg-coral p-4 text-fixed-ink">
      <p className="eyebrow">Plan complete</p>
      <h2 className="my-1 text-[34px]">You saw every stop</h2>
      <p className="text-[15px]">
        Your badges are saved under Badges. {c.projects.length - s.collected.length} more projects to explore.
      </p>
      <ButtonLink variant="dark" href="/scrapbook" className="mt-3 min-h-10">
        See my badges
      </ButtonLink>
    </div>
  );
}

function StopNumber({ n, current }: { n: number; current: boolean }) {
  return (
    <span
      className={`relative grid size-8 flex-none place-items-center font-display text-lg ${current ? "bg-yellow text-fixed-ink ring-2 ring-fixed-ink" : "border border-line bg-bg"}`}
    >
      {n}
    </span>
  );
}
