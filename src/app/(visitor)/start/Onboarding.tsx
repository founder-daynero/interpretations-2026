"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { InterestPicker } from "@/components/InterestPicker";
import { Logo, SmiLogo } from "@/components/Brand";
import type { Preferences } from "@/lib/domain/types";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useActions, useVisitor } from "@/lib/visitor/hooks";
import { PACES, PERSONAS, type PersonaId, type VisitorGroup } from "@/lib/visitor/personas";
import { visitorStore } from "@/lib/visitor/state";
import { FindChild } from "./FindChild";

const onBlueBtn =
  "inline-flex min-h-11 items-center justify-center rounded-control border-2 font-condensed text-[17px] uppercase tracking-[0.05em] px-[18px] font-semibold";
const bigBtn =
  "flex min-h-14 w-full items-center justify-center border-2 border-yellow bg-yellow px-5 font-condensed text-[19px] font-semibold tracking-[0.05em] text-fixed-ink uppercase disabled:opacity-40";
const textBtn = "min-h-11 self-start text-sm text-white/80 underline";

/**
 * The welcome screens are always the brand's black panel, whatever the phone's colour scheme. The
 * shared "blue" and "on-blue" tokens are re-pointed here so buttons and the interest tiles inside pick
 * up yellow-on-black.
 */
const panelColours = { "--blue": "#000000", "--on-blue": "#fbed21", "--muted": "#b3b3b3" } as CSSProperties;

type Step = "welcome" | "who" | "child" | "interests" | "pace";

/**
 * The welcome flow: who's visiting (parent, student or industry professional, each with its own
 * follow-up), interests, then how long they have and where they came in. It builds the journey and
 * opens the 3D campus map. Srishti parents can find their child's project by name first.
 */
export function Onboarding() {
  const c = useCatalog();
  const s = useVisitor();
  const router = useRouter();
  const params = useSearchParams();
  const { setGate, buildJourney } = useActions();
  const [step, setStep] = useState<Step>(
    // "swipe" is the old name, still used by links that are already out there.
    params.get("step") === "interests" || params.get("step") === "swipe" ? "interests" : "welcome",
  );
  const [prefs, setPrefs] = useState<Preferences>(s.prefs);
  const [busy, setBusy] = useState(false);
  // Each step starts at the top of the panel, not where the last one was scrolled to.
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panel.current?.scrollTo(0, 0);
  }, [step]);
  const gates = c.gates.filter((g) => g.active);
  const persona = s.persona ? PERSONAS[s.persona] : null;

  const setPersona = (id: PersonaId | null) => visitorStore.set((st) => ({ ...st, persona: id }));

  /** Builds the journey and opens the 3D map, on the given project if there is one. */
  const go = async (p: Preferences, opts: { count?: number; first?: string } = {}) => {
    setBusy(true);
    if (!visitorStore.get().gate && gates[0]) setGate(gates[0].id, false);
    await buildJourney(p, opts);
    router.push(opts.first ? `/map?to=${opts.first}` : "/map");
  };

  return (
    <div
      ref={panel}
      className="fixed inset-0 z-50 overflow-auto bg-fixed-ink text-white"
      style={panelColours}
      role="dialog"
      aria-modal="true"
      aria-label="Welcome"
    >
      <div
        aria-hidden
        className="brand-lines fixed top-[-10%] right-[-35%] h-[75vh] w-[130vw] max-w-[1100px] rotate-[-8deg] text-yellow opacity-30 md:right-[-10%]"
      />
      <div className="relative mx-auto flex min-h-full max-w-[980px] flex-col gap-5 px-[max(4vw,16px)] py-[clamp(20px,4vw,48px)]">
        {busy ? (
          <p className="font-display text-3xl">Planning your route…</p>
        ) : step === "welcome" ? (
          <>
            <SmiLogo className="w-[min(280px,70vw)] self-start" />
            <Logo tone="dark" className="mt-4 w-[min(420px,82vw)]" priority />
            <p className="eyebrow text-yellow">SMI Projects Exhibition · 18–19 December · 10 AM – 4 PM</p>
            <h1 className="text-[clamp(44px,9vw,96px)]">
              Welcome to <span className="highlight">Interpretations</span>
            </h1>
            <p className="max-w-[44ch] text-[19px]">
              {c.projects.length} projects are showing work across the campus. Seeing them all takes a whole day, so
              tell us what you&apos;re into and we&apos;ll plan seven stops for you.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                autoFocus
                className={`${onBlueBtn} border-yellow bg-yellow text-fixed-ink`}
                onClick={() => setStep("who")}
              >
                Get started
              </button>
              {s.onboarded && (
                <button className={`${onBlueBtn} border-white text-white`} onClick={() => router.push("/")}>
                  Back to my journey
                </button>
              )}
            </div>
          </>
        ) : step === "who" ? (
          <Who
            onNext={(id, mode) => {
              setPersona(id);
              setStep(mode === "child" ? "child" : "interests");
            }}
            onFast={(id) => {
              setPersona(id);
              void go({});
            }}
            onSkip={() => {
              setPersona(null);
              setStep("interests");
            }}
          />
        ) : step === "child" ? (
          <FindChild
            onBack={() => setStep("who")}
            onExplore={() => setStep("interests")}
            onPick={(projectId) => void go({}, { first: projectId })}
          />
        ) : step === "interests" ? (
          <>
            <button className={textBtn} onClick={() => setStep("who")}>
              Change who&apos;s visiting
            </button>
            <h1 className="text-[clamp(44px,9vw,88px)]">
              Follow your <span className="highlight">curiosity.</span>
            </h1>
            <p className="max-w-[44ch] text-[19px]">
              {persona?.intro ?? "There’s a lot to see. Let’s find your kind of thing."}
            </p>
            <InterestPicker
              initial={prefs}
              title={persona?.q ?? "What draws you in?"}
              intro="Pick a few. You can change them later."
              cta="Continue"
              surprise="I’m open to anything"
              onDone={(p) => {
                setPrefs(p);
                setStep("pace");
              }}
            />
          </>
        ) : (
          <Pace
            gates={gates}
            gate={s.gate}
            onPick={(id) => setGate(id, false)}
            onBack={() => setStep("interests")}
            onDone={(count) => void go(prefs, { count })}
          />
        )}
      </div>
    </div>
  );
}

function Choice({
  pressed,
  onClick,
  title,
  line,
}: {
  pressed: boolean;
  onClick: () => void;
  title: string;
  line?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`flex min-h-16 w-full flex-col items-start gap-0.5 rounded-card border-2 px-4 py-3 text-left ${
        pressed ? "border-yellow bg-yellow text-fixed-ink" : "border-white/30"
      }`}
    >
      <b className="font-condensed text-[19px] leading-tight font-semibold uppercase">{title}</b>
      {line && <span className={`text-sm ${pressed ? "text-fixed-ink/75" : "text-white/70"}`}>{line}</span>}
    </button>
  );
}

function Question({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5" role="group" aria-label={title}>
      <h2 className="text-[clamp(26px,5vw,36px)]">{title}</h2>
      {children}
    </div>
  );
}

const GROUPS: [VisitorGroup, string][] = [
  ["parent", "Parent"],
  ["student", "Student"],
  ["industry", "Industry professional"],
];

/** Who's visiting: a group, then which kind of parent or student. */
function Who({
  onNext,
  onFast,
  onSkip,
}: {
  onNext: (id: PersonaId, mode: "child" | "explore") => void;
  onFast: (id: PersonaId) => void;
  onSkip: () => void;
}) {
  const [group, setGroup] = useState<VisitorGroup | null>(null);
  const [persona, setPersona] = useState<PersonaId | null>(null);
  const [mode, setMode] = useState<"child" | "explore" | null>(null);
  const chosen: PersonaId | null = group === "industry" ? "industry" : persona;
  const ready = chosen !== null && (chosen !== "srishti-parent" || mode !== null);
  const fast = chosen === "industry" || chosen === "srishti-student";

  return (
    <>
      <h1 className="text-[clamp(44px,9vw,88px)]">
        Who&apos;s <span className="highlight">visiting?</span>
      </h1>
      <p className="max-w-[44ch] text-[19px]">
        Tell us a little about you. We&apos;ll shape the guide around your visit.
      </p>
      <Question title="I’m visiting as a…">
        {GROUPS.map(([id, label]) => (
          <Choice
            key={id}
            title={label}
            pressed={group === id}
            onClick={() => {
              if (group !== id) {
                setGroup(id);
                setPersona(null);
                setMode(null);
              }
            }}
          />
        ))}
      </Question>
      {group === "parent" && (
        <Question title="Which describes you?">
          <Choice
            title="My child studies at Srishti"
            line="Here to see their work and the exhibition"
            pressed={persona === "srishti-parent"}
            onClick={() => setPersona("srishti-parent")}
          />
          <Choice
            title="I’m thinking of Srishti for my child"
            line="Here to see how learning happens here"
            pressed={persona === "prospective-parent"}
            onClick={() => {
              setPersona("prospective-parent");
              setMode(null);
            }}
          />
        </Question>
      )}
      {persona === "srishti-parent" && (
        <Question title="How would you like to start?">
          <Choice
            title="See my child’s project first"
            line="Find it by your child’s name, then explore"
            pressed={mode === "child"}
            onClick={() => setMode("child")}
          />
          <Choice
            title="Explore the exhibition"
            line="Get a route through what interests you"
            pressed={mode === "explore"}
            onClick={() => setMode("explore")}
          />
        </Question>
      )}
      {group === "student" && (
        <Question title="Which describes you?">
          <Choice
            title="I study at Srishti"
            line="I know the campus. Just show me where the exhibits are"
            pressed={persona === "srishti-student"}
            onClick={() => setPersona("srishti-student")}
          />
          <Choice
            title="I study at another MAHE institute"
            line="Curious to see what Srishti makes"
            pressed={persona === "mahe-student"}
            onClick={() => setPersona("mahe-student")}
          />
          <Choice
            title="I’m thinking of joining Srishti"
            line="Here to get a feel for how and what you learn"
            pressed={persona === "prospective-student"}
            onClick={() => setPersona("prospective-student")}
          />
        </Question>
      )}
      {fast && chosen && (
        <div className="flex flex-wrap items-center gap-3">
          <button className={`${onBlueBtn} border-white text-white`} onClick={() => onFast(chosen)}>
            Skip to the map
          </button>
          <span className="flex-[1_1_220px] text-sm text-white/70">
            Go straight to the campus map with a route through every theme. You can narrow it later.
          </span>
        </div>
      )}
      <button className={bigBtn} disabled={!ready} onClick={() => chosen && onNext(chosen, mode ?? "explore")}>
        {chosen ? `Continue as ${PERSONAS[chosen].label}` : "Continue"}
      </button>
      <button className={textBtn} onClick={onSkip}>
        Skip this step
      </button>
    </>
  );
}

/** How long the visitor has (3, 5 or 7 stops) and the gate their route starts from. */
function Pace({
  gates,
  gate,
  onPick,
  onBack,
  onDone,
}: {
  gates: { id: string; name: string }[];
  gate: string | null;
  onPick: (id: string) => void;
  onBack: () => void;
  onDone: (count: number) => void;
}) {
  const [count, setCount] = useState(5);
  // A gate's QR code or NFC tag (/g/<gate>) has set it already; otherwise the visitor picks one.
  const start = gates.find((g) => g.id === gate) ? (gate ?? "") : "";
  return (
    <>
      <button className={textBtn} onClick={onBack}>
        Back to interests
      </button>
      <h1 className="text-[clamp(44px,9vw,88px)]">
        Make a little <span className="highlight">time for it.</span>
      </h1>
      <p className="max-w-[44ch] text-[19px]">A few stops, or a proper wander?</p>
      <div role="radiogroup" aria-label="How long do you have?" className="flex flex-col gap-2.5">
        <h2 className="text-[clamp(26px,5vw,36px)]">How long do you have?</h2>
        {PACES.map((p) => (
          <button
            key={p.stops}
            type="button"
            role="radio"
            aria-checked={count === p.stops}
            onClick={() => setCount(p.stops)}
            className={`flex min-h-16 w-full flex-col items-start gap-0.5 rounded-card border-2 px-4 py-3 text-left ${
              count === p.stops ? "border-yellow bg-yellow text-fixed-ink" : "border-white/30"
            }`}
          >
            <b className="font-condensed text-[19px] leading-tight font-semibold uppercase">{p.title}</b>
            <span className="text-sm opacity-75">{p.line}</span>
          </button>
        ))}
      </div>
      <label className="flex flex-col gap-2">
        <span className="font-display text-[clamp(26px,5vw,36px)]">Where are you starting?</span>
        <select
          value={start}
          onChange={(e) => onPick(e.target.value)}
          className="min-h-12 rounded-control border-2 border-white bg-fixed-ink px-3 font-condensed text-[18px] font-semibold text-white uppercase"
        >
          {!start && (
            <option value="" disabled>
              Pick the gate you came in by
            </option>
          )}
          {gates.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
      <p className="text-sm text-white/70">These are relaxed visit estimates. Stay longer wherever you like.</p>
      <button className={bigBtn} disabled={!start} onClick={() => onDone(count)}>
        Find my route
      </button>
    </>
  );
}
