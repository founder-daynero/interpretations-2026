"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { floorName, roomPhrase } from "@/lib/domain/campus";
import { ButtonLink, Swatch } from "@/components/ui";
import { ClusterIcon } from "@/components/ClusterIcon";
import { PostcardButton } from "@/components/PostcardButton";
import { postcardSeen } from "@/lib/visitor/postcard";
import { BRAND, clusterColour, inkOn } from "@/lib/theme";
import type { Stop } from "@/lib/domain/routing";
import { formatHHMM } from "@/lib/domain/time";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { isSeen, useActions, useBadgesOn, useHydrated, usePlan, useProgress, useVisitor } from "@/lib/visitor/hooks";
import { replacingScreen } from "@/lib/visitor/history";
import { BadgeReminder } from "@/components/BadgeReminder";
import { QrScanButton } from "@/components/QrScan";
import { CURATED_FLOW } from "@/lib/visitor/flow";
import { hasJourneys, openRoute } from "@/lib/domain/exhibitions";
import { OpenRoute } from "@/components/OpenRoute";

/**
 * The home screen: where you are and a way to the map, the next stop as one card with its actions
 * always showing (tap it for the details), and the rest of the journey listed below it.
 */
export function JourneyView() {
  const s = useVisitor();
  const c = useCatalog();
  const hydrated = useHydrated();
  const router = useRouter();

  useEffect(() => {
    if (hydrated && !s.onboarded) {
      replacingScreen();
      router.replace("/start");
    }
  }, [hydrated, s.onboarded, router]);

  if (!hydrated || !s.onboarded) return <p className="p-5 text-muted">Loading your plan…</p>;
  // A show with no curated route (Intersections): where to walk, in place of a list of stops.
  if (openRoute(s.exhibition) && c.projects.length === 0)
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 p-3 pb-28 md:p-4">
        <OpenRoute exhibition={s.exhibition} />
        <LiveFirst />
      </div>
    );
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
  const badges = useBadgesOn();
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
      {badges && (
        <QrScanButton
          label="Scan badge"
          className="flex min-h-11 flex-none items-center gap-1.5 rounded-full border border-line bg-yellow px-3.5 text-[13px] font-semibold text-fixed-ink"
        />
      )}
    </div>
  );
}

function JourneyPanel() {
  const c = useCatalog();
  const s = useVisitor();
  const { plan } = usePlan();
  const { visitedPicks } = useProgress();
  const next = plan.stops[0];
  const { markDone } = useActions();
  const seen = s.picks
    .filter((id) => isSeen(s, id))
    .map((id) => c.byId.get(id))
    .filter((p) => p !== undefined);
  const [remind, setRemind] = useState<string | null>(null);
  const remindOf = remind ? c.byId.get(remind) : undefined;
  const messages = [...s.notes, ...plan.dropped.map((d) => `${d.project.title} is off today's route. ${d.reason}`)];

  return (
    <section aria-label="My plan" className="relative z-10 flex min-h-0 flex-1 flex-col gap-3 bg-bg p-3 md:p-4">
      {CURATED_FLOW && visitedPicks === 0 && next && <CuratedBanner />}
      {/* A live event you added comes first: pinned above the stops until it starts, whatever is next. */}
      <LiveFirst />
      {/* Where you're heading now stays pinned on top; the journey scrolls in its own box below it. */}
      <div className="flex-none">{next ? <StopCarousel stops={plan.stops} onRemind={setRemind} /> : <DoneCard />}</div>
      {/* Held here, not on the card: saying "I'm here" can reorder the stops and remount the cards. */}
      {remindOf && <BadgeReminder project={remindOf} onClose={() => setRemind(null)} />}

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
                {/* A project marked done by hand can go back on the plan; a tapped badge stays. */}
                {s.done.includes(p.id) && !s.collected.includes(p.id) && (
                  <button
                    className="-my-1 flex-none self-start px-1 pt-1 text-[13px] font-semibold underline underline-offset-[3px]"
                    onClick={() => markDone(p.id, false)}
                    aria-label={`Not done yet: put ${p.title} back on my plan`}
                  >
                    Undo
                  </button>
                )}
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
                    <StopNumber
                      n={visitedPicks + i + 1}
                      current={i === 0}
                      color={st.kind === "project" ? clusterColour(st.project.clusters[0] ?? "") : BRAND.black}
                    />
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
          <PostcardLink />
        </div>
      </div>
      <div className="flex flex-none flex-wrap gap-2">
        {/* Only Interim has journeys to choose; the other shows route through all their classes. */}
        {hasJourneys(s.exhibition) && (
          <ButtonLink variant="ghost" href="/start?step=interests" className="min-h-11 flex-1">
            Change my interests
          </ButtonLink>
        )}
        <ButtonLink variant="ghost" href="/projects" className="min-h-11 flex-1">
          See all {c.projects.length} projects
        </ButtonLink>
      </div>
    </section>
  );
}

/**
 * The next live event in the plan, pinned on top of My plan when it isn't already the stop you're heading
 * to, so an event you chose is never buried under the projects fitted in before it. The route already
 * keeps events fixed in time and drops projects, never events, when the day runs short.
 */
function LiveFirst() {
  const c = useCatalog();
  const { plan } = usePlan();
  const i = plan.stops.findIndex((st) => st.kind === "event");
  if (i <= 0) return null;
  const st = plan.stops[i];
  if (st.kind !== "event") return null;
  const e = st.event;
  return (
    <div
      className="flex flex-none items-center gap-3 rounded-card border border-fixed-ink bg-fixed-ink py-2 pr-2 pl-3 text-white"
      data-testid="live-first"
    >
      <span className="grid size-10 flex-none place-items-center rounded-full bg-yellow font-display text-[15px] leading-none text-fixed-ink">
        {formatHHMM(st.arrive)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="eyebrow block text-[10px] text-yellow">
          Your live event · {i} stop{i === 1 ? "" : "s"} before it
        </span>
        <b className="block truncate text-[15px] leading-snug">{e.title}</b>
        <span className="block truncate text-[12px] opacity-80">
          {c.buildingName(e.buildingId)}, {e.room}
        </span>
      </span>
      <Link
        href={`/map?b=${e.buildingId}`}
        className="flex min-h-10 flex-none items-center rounded-control bg-yellow px-3 text-[13px] font-semibold text-fixed-ink no-underline"
      >
        Map
      </Link>
    </div>
  );
}

/** The next stop, small by default. Tap it to see where it is and what to do; tap again to close. */
const stopKey = (st: Stop) => (st.kind === "project" ? st.project.id : st.kind === "event" ? st.event.id : "x");

/**
 * The top box pages through every stop still to come. Only one card shows at a time; you move by
 * swiping (or dragging) the card itself. The row slides on an ease-out and the incoming card fades and
 * settles in, so looking ahead feels like turning a page rather than scrolling a strip.
 */
function StopCarousel({ stops, onRemind }: { stops: Stop[]; onRemind: (projectId: string) => void }) {
  const { visitedPicks } = useProgress();
  const [at, setAt] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
  const [swiped, setSwiped] = useState(false);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const moved = useRef(false);
  const width = useRef(1);
  const [boxW, setBoxW] = useState(1);
  const last = stops.length - 1;
  const cur = Math.min(at, last);
  let projectsBefore = 0;
  const numbered = stops.map((st) => {
    const n = visitedPicks + projectsBefore + 1;
    if (st.kind === "project") projectsBefore++;
    return n;
  });
  const go = (i: number) => {
    setAt(Math.max(0, Math.min(last, i)));
    setSwiped(true);
  };
  // Past either end the card gives a little, then springs back.
  const offset = drag === null ? 0 : (cur === 0 && drag > 0) || (cur === last && drag < 0) ? drag / 3 : drag;
  // While dragging, the card you are pulling in fades and settles with your finger, so the gap never
  // shows blank; on release everything eases to rest.
  const p = Math.min(1, Math.abs(offset) / boxW);
  const incoming = offset < 0 ? cur + 1 : offset > 0 ? cur - 1 : -1;
  const cardStyle = (i: number): CSSProperties => {
    if (drag !== null && drag !== 0) {
      if (i === cur) return { opacity: 1 - p * 0.5, transition: "none" };
      if (i === incoming) {
        const dir = i > cur ? 1 : -1;
        return {
          opacity: p,
          transform: `translateX(${dir * 28 * (1 - p)}px) scale(${0.97 + 0.03 * p})`,
          transition: "none",
        };
      }
      return { opacity: 0, transition: "none" };
    }
    return {
      opacity: i === cur ? 1 : 0,
      transform: i === cur ? "none" : `translateX(${i > cur ? 28 : -28}px) scale(.97)`,
      transition: "opacity 440ms ease, transform 560ms cubic-bezier(.22,1,.36,1)",
      transitionDelay: i === cur ? "90ms" : "0ms",
    };
  };
  const end = () => {
    if (drag !== null && moved.current) {
      if (drag < -width.current * 0.16) go(cur + 1);
      else if (drag > width.current * 0.16) go(cur - 1);
    }
    start.current = null;
    setDrag(null);
  };
  return (
    <>
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label={`Stops still to come, ${cur + 1} of ${stops.length}. Swipe or use the arrow keys.`}
        tabIndex={stops.length > 1 ? 0 : undefined}
        className="overflow-hidden rounded-card outline-offset-2"
        style={{ touchAction: "pan-y" }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(cur + 1);
          if (e.key === "ArrowLeft") go(cur - 1);
        }}
        onPointerDown={(e) => {
          if (stops.length < 2) return;
          start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
          moved.current = false;
          width.current = e.currentTarget.offsetWidth;
          setBoxW(width.current);
        }}
        onPointerMove={(e) => {
          const st = start.current;
          if (!st) return;
          const dx = e.clientX - st.x;
          if (!moved.current) {
            // A sideways move starts a swipe; a mostly vertical one is the page scrolling.
            if (Math.abs(dx) < 8) return;
            if (Math.abs(e.clientY - st.y) > Math.abs(dx)) {
              start.current = null;
              return;
            }
            moved.current = true;
            e.currentTarget.setPointerCapture(st.id);
          }
          setDrag(dx);
        }}
        onPointerUp={end}
        onPointerCancel={end}
        // Starting a drag on a link would otherwise drag the link itself and cancel the swipe.
        onDragStart={(e) => e.preventDefault()}
        // A swipe that ends over a button or link must not also press it.
        onClickCapture={(e) => {
          if (moved.current) {
            e.preventDefault();
            e.stopPropagation();
            moved.current = false;
          }
        }}
      >
        <ol
          data-testid="stop-carousel"
          className="flex"
          style={{
            transform: `translateX(calc(${-cur * 100}% + ${offset}px))`,
            transition: drag === null ? "transform 560ms cubic-bezier(.22,1,.36,1)" : "none",
          }}
        >
          {stops.map((st, i) => (
            <li
              key={stopKey(st) + i}
              aria-hidden={i !== cur}
              inert={i !== cur}
              className="w-full flex-none"
              style={cardStyle(i)}
            >
              <NextCard stop={st} n={numbered[i]} first={i === 0} onRemind={onRemind} />
            </li>
          ))}
        </ol>
      </div>
      {stops.length > 1 && (
        <CarouselDots
          count={stops.length}
          cur={cur}
          go={go}
          hint={swiped ? null : "Swipe for the next stop"}
          colours={stops.map((st) =>
            st.kind === "project" ? clusterColour(st.project.clusters[0] ?? "") : BRAND.black,
          )}
        />
      )}
    </>
  );
}

/**
 * Shows that the stop card is one of several: a dot for each stop still to come, the current one
 * stretched into a bar, with arrows either side for a mouse. Tapping a dot jumps to that stop. Until
 * the visitor first swipes, a short hint sits under the dots.
 */
function CarouselDots({
  count,
  cur,
  go,
  hint,
  colours,
}: {
  count: number;
  cur: number;
  go: (i: number) => void;
  hint: string | null;
  colours: string[];
}) {
  const arrow =
    "grid size-9 flex-none place-items-center rounded-full border border-line text-ink transition-[opacity,transform] duration-150 ease-out active:scale-[.94] disabled:pointer-events-none disabled:opacity-30";
  return (
    <div className="mt-2" data-testid="stop-dots">
      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          className={arrow}
          onClick={() => go(cur - 1)}
          disabled={cur === 0}
          aria-label="Previous stop"
        >
          <Chevron dir={-1} />
        </button>
        <ol className="flex min-w-0 flex-wrap items-center justify-center" aria-label={`Stop ${cur + 1} of ${count}`}>
          {Array.from({ length: count }, (_, i) => (
            <li key={i}>
              {/* The hit area is a full 28px tall; the dot inside it is small. */}
              <button
                type="button"
                onClick={() => go(i)}
                aria-label={`Stop ${i + 1} of ${count}`}
                aria-current={i === cur ? "step" : undefined}
                className="grid h-7 place-items-center px-[3px]"
              >
                <i
                  className={`block h-2 rounded-full border transition-[width,background-color] duration-300 ease-out ${
                    i === cur ? "w-6 border-ink" : "w-2 border-line"
                  }`}
                  style={{ background: i === cur ? colours[i] : "var(--line)" }}
                />
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          className={arrow}
          onClick={() => go(cur + 1)}
          disabled={cur === count - 1}
          aria-label="Next stop"
        >
          <Chevron dir={1} />
        </button>
      </div>
      {hint && (
        <p className="mt-0.5 text-center text-[12px] text-muted" aria-hidden>
          {hint}
        </p>
      )}
    </div>
  );
}

function Chevron({ dir }: { dir: 1 | -1 }) {
  return (
    <svg viewBox="0 0 16 16" className="size-4" aria-hidden style={{ transform: dir < 0 ? "scaleX(-1)" : undefined }}>
      <path
        d="M6 3l5 5-5 5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function NextCard({
  stop,
  n,
  first,
  onRemind,
}: {
  stop: Stop;
  n: number;
  first: boolean;
  onRemind: (projectId: string) => void;
}) {
  const c = useCatalog();
  const s = useVisitor();
  const { from } = usePlan();
  const { setHere, markDone } = useActions();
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

  const title = project ? project.title : stop.kind === "event" ? stop.event.title : "";
  const line = project ? project.oneLiner : stop.kind === "event" ? stop.event.description : "";
  const eyebrow = project
    ? first
      ? `Heading to · stop ${n} of ${s.picks.length}`
      : `Stop ${n} of ${s.picks.length} · around ${formatHHMM(stop.arrive)}`
    : `${first ? "Next" : "Then"} · live at ${formatHHMM(stop.arrive)}`;
  const textLink = "text-[14px] leading-5 font-semibold underline decoration-1 underline-offset-[3px]";
  const cluster = project ? c.clusters.find((x) => x.id === project.clusters[0]) : undefined;
  const colour = project ? clusterColour(project.clusters[0] ?? "") : BRAND.black;

  return (
    // Every card in the carousel is as tall as the tallest, with its buttons along the bottom, so a
    // swipe never leaves an empty band under a shorter card.
    <div
      className="flex h-full flex-col rounded-card border border-white/25 bg-fixed-ink p-4 text-white select-none"
      data-testid={first ? "next-stop" : "later-stop"}
    >
      {/* The number box is as tall as the eyebrow and one line of title beside it. */}
      <div className="flex items-start gap-3">
        {/* Filled with the stop's cluster colour, as its pin is on the map. */}
        <span
          className="grid size-11 flex-none place-items-center rounded-full border-2 border-white font-display text-[22px] leading-none"
          style={{ background: colour, color: inkOn(colour) }}
        >
          {project ? n : formatHHMM(stop.arrive)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="eyebrow truncate !text-[11px] !leading-[14px] !tracking-[0.1em]">{eyebrow}</p>
          <h3 className="mt-1 line-clamp-2 font-display text-[26px] leading-[26px] text-balance">{title}</h3>
          {cluster && (
            <p className="mt-1.5 flex items-center gap-1.5 text-[13px] leading-4 font-semibold">
              <ClusterIcon id={cluster.id} className="size-5" />
              {cluster.name}
            </p>
          )}
        </div>
      </div>
      {/* Where it is, up front: the building in bold, then the floor and room. */}
      {(project || stop.kind === "event") && (
        <p
          className="mt-3 flex items-start gap-2 rounded-control border-2 border-white bg-white/10 px-3 py-2 text-[15px] leading-5 text-white"
          data-testid="stop-location"
        >
          <svg viewBox="0 0 24 24" className="mt-px size-5 flex-none" fill="currentColor" aria-hidden>
            <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z" />
          </svg>
          <span className="sr-only">Where: </span>
          <span>
            <b>{c.buildingName(buildingId)}</b>
            {project
              ? project.roomConfirmed
                ? `, ${floorName(project.floor)}, ${roomPhrase(project.room)}`
                : `, ${floorName(project.floor)}`
              : stop.kind === "event"
                ? `, ${stop.event.room}`
                : ""}
          </span>
        </p>
      )}
      <p className={`mt-3 text-[15px] leading-[1.4] ${open ? "" : "line-clamp-2"}`}>{line}</p>
      <div id={`stop-more-${stopKey(stop)}`} hidden={!open} className="mt-3 border-t border-white/30 pt-3">
        <p className="text-[14px] leading-5">
          {project
            ? `Project ${project.n}, ${c.buildingName(project.buildingId)}${project.roomConfirmed ? `, ${roomPhrase(project.room)}` : ""}${project.roomConfirmed ? `, ${floorName(project.floor)}` : ""}.`
            : stop.kind === "event"
              ? `${c.buildingName(stop.event.buildingId)}, ${stop.event.room}.`
              : ""}
        </p>
        <p className="mt-2 flex flex-wrap gap-1.5 empty:hidden">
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
              className="border border-white px-2 py-0.5 font-condensed text-[13px] font-semibold tracking-[0.04em] uppercase"
            >
              {label}
            </span>
          ))}
        </p>
        {project && c.zones.some((z) => z.buildingId === project.buildingId) && (
          <p className="mt-2 text-[14px] leading-5">Tricky to find. The map has a street view that walks you there.</p>
        )}
      </div>
      <div className="mt-auto grid gap-2 pt-4">
        {/* On the stop you're heading to, saying you've arrived is the main thing to do. */}
        {project && first && !atStop && (
          <button
            data-testid="at-stop"
            className="flex min-h-11 w-full items-center justify-center gap-2.5 rounded-control border-2 border-white bg-[#e52e82] px-3 text-[15px] sm:min-h-12 sm:text-[16px] font-bold text-fixed-ink transition-transform duration-150 ease-out active:scale-[.97]"
            onClick={() => {
              setHere(buildingId);
              // Visitors collecting badges get a reminder to find this class's mascot tag.
              if (badges && !s.collected.includes(project.id)) onRemind(project.id);
            }}
          >
            <PinIcon />
            I&apos;m at this stop
          </button>
        )}
        {project && first && atStop && (
          <div className="flex min-h-11 items-center gap-2 rounded-control border-2 border-white bg-white/10 px-3 sm:min-h-12">
            <span className="flex flex-1 items-center gap-2 text-[15px] font-bold">
              <span className="here-dot relative inline-block size-3 flex-none rounded-full bg-[#e52e82]" aria-hidden />
              You&apos;re here
            </span>
            {badges && !s.collected.includes(project.id) && (
              <button
                className="-my-1 min-h-10 flex-none rounded-control border-2 border-white bg-[#e52e82] px-3 text-[14px] font-bold text-fixed-ink"
                onClick={() => onRemind(project.id)}
              >
                Collect the badge
              </button>
            )}
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <ButtonLink
            variant="dark"
            className="!bg-yellow px-2 !text-fixed-ink"
            href={project ? `/map?to=${project.id}` : buildingId ? `/map?b=${buildingId}` : "/map"}
          >
            Show on map
          </ButtonLink>
          {project ? (
            <ButtonLink
              variant="dark"
              className="!border-white !bg-transparent px-2 !text-white"
              href={`/projects/${project.n}`}
            >
              About it
            </ButtonLink>
          ) : (
            <ButtonLink variant="dark" className="!border-white !bg-transparent px-2 !text-white" href="/live">
              All events
            </ButtonLink>
          )}
        </div>
        {/* Seen it: tick it off and move on to the next stop, badge or no badge. The button turns into
            "Done, I've seen it" for a moment before the next stop slides in, so the tap feels confirmed. */}
        {project && <MarkDone onDone={() => markDone(project.id)} />}
      </div>
      <div className="mt-3 flex min-h-6 items-center justify-end">
        <button
          className={`-my-2.5 flex-none py-2.5 ${textLink}`}
          aria-expanded={open}
          aria-controls={`stop-more-${stopKey(stop)}`}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "Fewer details" : "Details"}
        </button>
      </div>
    </div>
  );
}

/** "Mark as done", which becomes "Done, I've seen it" with a tick before the journey moves on. */
function MarkDone({ onDone }: { onDone: () => void }) {
  const [marked, setMarked] = useState(false);
  useEffect(() => {
    if (!marked) return;
    const t = setTimeout(onDone, 900);
    return () => clearTimeout(t);
    // onDone is a fresh closure each render; the timer only needs starting once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marked]);
  return (
    <button
      data-testid="mark-done"
      aria-live="polite"
      disabled={marked}
      className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-control border-2 border-white px-3 text-[15px] font-semibold transition-colors duration-200 ${
        marked ? "mark-done-pop bg-[#278d73] text-white" : "bg-transparent text-white"
      }`}
      onClick={() => setMarked(true)}
    >
      <span
        aria-hidden
        className={`grid size-5 flex-none place-items-center rounded-full border-2 text-[12px] leading-none ${
          marked ? "border-white bg-white text-[#278d73]" : "border-white"
        }`}
      >
        {marked ? "✓" : ""}
      </span>
      {marked ? "Done, I’ve seen it" : "Mark as done"}
    </button>
  );
}

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 flex-none" aria-hidden>
      <path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z" fill="currentColor" />
      <circle cx="12" cy="10" r="2.6" fill="#e52e82" />
    </svg>
  );
}

/**
 * A quiet line at the end of the journey: the visitor's postcard, to open and share any time, and the
 * door to sign-in, so the plan keeps the artifact's look.
 */
function PostcardLink() {
  const seen = postcardSeen(useVisitor()).length;
  return (
    <div className="mt-1 grid gap-2 border-t border-line pt-3 text-[14px] leading-5" data-testid="postcard-link">
      <p>
        {seen === 0
          ? "Your postcard fills up as you go: mark a stop done, or scan or tap its mascot."
          : `Your postcard has ${seen} project${seen === 1 ? "" : "s"} on it so far, to keep and send to friends.`}{" "}
        <Link href="/account" className="font-semibold">
          Sign in
        </Link>{" "}
        to keep your plan on any phone.
      </p>
      <PostcardButton variant="ghost" className="min-h-10 justify-self-start">
        See my postcard
      </PostcardButton>
    </div>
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
        <div className="mt-3 flex flex-wrap gap-2">
          <PostcardButton variant="dark" className="min-h-10">
            Open my postcard
          </PostcardButton>
          <ButtonLink variant="light" href="/projects" className="min-h-10">
            See all projects
          </ButtonLink>
        </div>
      </div>
    );
  return (
    <div className="rounded-card border border-fixed-ink bg-coral p-4 text-fixed-ink">
      <p className="eyebrow">Plan complete</p>
      <h2 className="my-1 text-[34px]">You saw every stop</h2>
      <p className="text-[15px]">
        Your badges are saved under Badges. {c.projects.length - s.collected.length} more projects to explore.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <PostcardButton variant="dark" className="min-h-10">
          Open my postcard
        </PostcardButton>
        <ButtonLink variant="light" href="/scrapbook" className="min-h-10">
          See my badges
        </ButtonLink>
      </div>
    </div>
  );
}

/** The stop's number in its cluster colour, the same as its pin on the map. The current stop is ringed. */
function StopNumber({ n, current, color }: { n: number; current: boolean; color: string }) {
  return (
    <span
      className={`relative grid size-8 flex-none place-items-center rounded-full border border-fixed-ink font-display text-lg ${current ? "ring-2 ring-fixed-ink ring-offset-2 ring-offset-bg" : ""}`}
      style={{ background: color, color: inkOn(color) }}
    >
      {n}
    </span>
  );
}

/**
 * Test flow only: on My plan straight after onboarding, a line that says why these stops, with the one
 * thing to do next, start on the map.
 */
function CuratedBanner() {
  const c = useCatalog();
  const s = useVisitor();
  const { plan, now } = usePlan();
  const minutes = Math.max(5, Math.round((plan.end - now) / 5) * 5);
  const loved = Object.entries(s.prefs)
    .filter(([, v]) => v === "love" || v === "like")
    .map(([id]) => c.clusters.find((k) => k.id === id))
    .filter((k) => k !== undefined);
  const first = plan.stops.find((st) => st.kind === "project");
  // One slim row, so the next stop and the journey below keep their room.
  return (
    <div
      className="tile-in flex flex-none items-center gap-3 rounded-card border border-fixed-ink bg-fixed-ink py-2 pr-2 pl-3 text-white"
      data-testid="curated-banner"
    >
      <span className="min-w-0 flex-1">
        <span className="eyebrow block text-[10px] text-yellow">Curated for you</span>
        <span className="flex items-center gap-1.5 text-[13px] leading-snug">
          {loved.length > 0 && (
            <span className="flex flex-none -space-x-1" aria-hidden>
              {loved.slice(0, 4).map((k) => (
                <Swatch key={k.id} color={clusterColour(k.id)} className="size-3 ring-1 ring-fixed-ink" />
              ))}
            </span>
          )}
          <span className="line-clamp-2">
            {plan.stops.length} stops, about {minutes} min
            {loved.length ? `, from ${loved.map((k) => k.name).join(", ")}` : ", across the show"}, in walking order
          </span>
        </span>
      </span>
      <ButtonLink
        variant="coral"
        className="min-h-11 flex-none px-3 whitespace-nowrap"
        href={first ? `/map?to=${first.project.id}` : "/map"}
      >
        Start on the map
      </ButtonLink>
    </div>
  );
}
