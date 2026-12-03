"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { exact, MAKERS, suggest, words, yearLabel, type Student } from "@/lib/visitor/students";

const bigBtn =
  "flex min-h-14 w-full items-center justify-center border-2 border-yellow bg-yellow px-5 font-condensed text-[19px] font-semibold tracking-[0.05em] text-fixed-ink uppercase";
const ghostBtn =
  "flex min-h-12 w-full items-center justify-center border-2 border-white px-5 font-condensed text-[17px] font-semibold tracking-[0.05em] text-white uppercase";
const textBtn = "min-h-11 self-start text-sm text-white/80 underline";

type View =
  | { kind: "search"; browse: boolean }
  | { kind: "year"; list: Student[] }
  | { kind: "all"; list: Student[] }
  | { kind: "result"; person: Student };

/**
 * Find my child: a Srishti parent types their child's full name and gets the child's project, which
 * becomes the first stop on the map. Close spellings are suggested; the year narrows shared names.
 */
export function FindChild({
  onBack,
  onExplore,
  onPick,
}: {
  onBack: () => void;
  onExplore: () => void;
  onPick: (projectId: string) => void;
}) {
  const c = useCatalog();
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState("");
  const [view, setView] = useState<View>({ kind: "search", browse: false });
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (view.kind === "search") input.current?.focus();
  }, [view.kind]);

  const first = (words(asked)[0] ?? "").replace(/^./, (x) => x.toUpperCase()) || "your child";
  const title = (id: string) => c.byId.get(id)?.title ?? id;

  const search = (e: FormEvent) => {
    e.preventDefault();
    const typed = q.trim();
    setAsked(typed);
    const hits = exact(typed);
    if (hits.length === 1) setView({ kind: "result", person: hits[0] });
    else setView({ kind: "search", browse: false });
  };

  const byYear = (list: Student[]) => {
    const years = [...new Set(list.map((p) => p.year))];
    setView(years.length < 2 ? { kind: "all", list } : { kind: "year", list });
  };

  const Row = ({ p }: { p: Student }) => (
    <button
      type="button"
      onClick={() => setView({ kind: "result", person: p })}
      className="flex min-h-14 w-full flex-col items-start rounded-card border-2 border-white/30 px-4 py-2.5 text-left"
    >
      <b className="font-condensed text-[19px] leading-tight font-semibold uppercase">{p.name}</b>
      <span className="text-sm text-white/70">
        {yearLabel(p.year)} · {p.projects.map(title).join(" · ")}
      </span>
    </button>
  );

  const ProjectBlock = ({ id }: { id: string }) => {
    const p = c.byId.get(id);
    return (
      <div className="flex flex-col gap-2 border-t border-white/25 pt-3">
        <p className="font-condensed text-[21px] leading-tight font-semibold uppercase">{p?.fullTitle ?? id}</p>
        {MAKERS[id] ? (
          <p className="text-white/80">{MAKERS[id]}</p>
        ) : (
          <>
            {p && (
              <p className="text-sm text-white/70">
                {c.buildingName(p.buildingId)}
                {p.roomConfirmed ? `, room ${p.room}` : " · room to be confirmed"}
              </p>
            )}
            <button className={bigBtn} onClick={() => onPick(id)}>
              Show me the way
            </button>
          </>
        )}
      </div>
    );
  };

  if (view.kind === "result") {
    const { person } = view;
    const exhibits = person.projects.filter((id) => !MAKERS[id]);
    const makes = person.projects.filter((id) => MAKERS[id]);
    return (
      <>
        <button className={textBtn} onClick={() => setView({ kind: "search", browse: true })}>
          Not who you&apos;re looking for?
        </button>
        <p className="eyebrow text-yellow">{yearLabel(person.year)}</p>
        <h1 className="text-[clamp(36px,7vw,64px)]">
          {exhibits.length ? (
            <>
              Here&apos;s how to get to <span className="highlight">{person.name}</span>&apos;s project
            </>
          ) : (
            <>
              <span className="highlight">{person.name}</span> helped make the exhibition itself
            </>
          )}
        </h1>
        {exhibits.map((id) => (
          <ProjectBlock key={id} id={id} />
        ))}
        {makes.length > 0 && exhibits.length > 0 && (
          <p className="text-white/80">{person.name.split(" ")[0]} also helped make the exhibition itself:</p>
        )}
        {makes.map((id) => (
          <ProjectBlock key={id} id={id} />
        ))}
        {!exhibits.length && (
          <button className={bigBtn} onClick={onExplore}>
            Explore the exhibition
          </button>
        )}
      </>
    );
  }

  if (view.kind === "year") {
    const years = [...new Set(view.list.map((p) => p.year))];
    return (
      <>
        <button className={textBtn} onClick={() => setView({ kind: "search", browse: true })}>
          Back
        </button>
        <p className="eyebrow text-yellow">One more check</p>
        <h1 className="text-[clamp(36px,7vw,64px)]">Which year is your child in?</h1>
        {years.map((y) => (
          <button
            key={y}
            className={ghostBtn}
            onClick={() => {
              const l = view.list.filter((p) => p.year === y);
              setView(l.length === 1 ? { kind: "result", person: l[0] } : { kind: "all", list: l });
            }}
          >
            {yearLabel(y)}
          </button>
        ))}
        <button className={textBtn} onClick={() => setView({ kind: "all", list: view.list })}>
          I&apos;m not sure
        </button>
      </>
    );
  }

  if (view.kind === "all") {
    return (
      <>
        <button className={textBtn} onClick={() => setView({ kind: "search", browse: true })}>
          Back
        </button>
        <p className="eyebrow text-yellow">All possible matches</p>
        <h1 className="text-[clamp(36px,7vw,64px)]">Here are the projects these students are part of</h1>
        {view.list.map((p) => (
          <Row key={p.i} p={p} />
        ))}
      </>
    );
  }

  // Search, with what the last search found.
  const hits = asked ? exact(asked) : [];
  const close = asked ? suggest(asked).filter((p) => !hits.includes(p)) : [];
  const list = view.browse ? [...hits, ...close] : hits.length > 1 ? hits : close;
  const unsure = () => {
    const same = list.filter((p) => p.words[0] === list[0].words[0]);
    byYear(same.length > 1 ? same : list);
  };
  return (
    <>
      <div className="flex justify-between gap-4">
        <button className={textBtn} onClick={onBack}>
          Back
        </button>
        <button className={textBtn} onClick={onExplore}>
          Skip to the exhibition
        </button>
      </div>
      <p className="eyebrow text-yellow">Find your child&apos;s project</p>
      <h1 className="text-[clamp(36px,7vw,64px)]">What&apos;s your child&apos;s full name?</h1>
      <form onSubmit={search} className="flex gap-2" autoComplete="off">
        <label className="sr-only" htmlFor="child-name">
          Child&apos;s full name
        </label>
        <input
          ref={input}
          id="child-name"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="First name and surname"
          enterKeyHint="search"
          className="min-h-12 min-w-0 flex-1 rounded-control border-2 border-white bg-fixed-ink px-3 text-[17px] text-white placeholder:text-white/50"
        />
        <button className="min-h-12 border-2 border-yellow bg-yellow px-5 font-condensed text-[17px] font-semibold tracking-[0.05em] text-fixed-ink uppercase">
          Find
        </button>
      </form>
      <div aria-live="polite" className="flex flex-col gap-2.5">
        {asked && !list.length && (
          <p>
            <b>We couldn&apos;t find &ldquo;{asked}&rdquo;.</b> Check the spelling, or ask at the help desk near the
            entrance.
          </p>
        )}
        {asked && list.length > 0 && (
          <>
            <p className="text-white/80">
              {view.browse
                ? "Pick the right student, or change the name above."
                : hits.length > 1
                  ? `${hits.length} students have this name. Which one is yours?`
                  : `No exact match for “${asked}”. Did you mean:`}
            </p>
            {list.map((p) => (
              <Row key={p.i} p={p} />
            ))}
            <button className={ghostBtn} onClick={unsure}>
              I&apos;m not sure which project {first} is in
            </button>
          </>
        )}
      </div>
    </>
  );
}
