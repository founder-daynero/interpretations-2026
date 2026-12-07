"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { InterestPicker } from "@/components/InterestPicker";
import { Logo, SmiLogo } from "@/components/Brand";
import type { Preferences } from "@/lib/domain/types";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useActions, useVisitor } from "@/lib/visitor/hooks";
import { PACES, PERSONAS, type PersonaId, type VisitorGroup } from "@/lib/visitor/personas";
import { visitorStore } from "@/lib/visitor/state";
import {
  Check,
  Choice,
  Footer,
  Frame,
  GROUP_ICONS,
  Intro,
  Label,
  Title,
  cardClass,
  primaryBtn,
  textBtn,
} from "@/components/OnboardingParts";
import { FindChild } from "./FindChild";

const onBlueBtn =
  "inline-flex min-h-11 items-center justify-center rounded-control border-2 font-condensed text-[17px] uppercase tracking-[0.05em] px-[18px] font-semibold";

/**
 * The welcome screens are always the brand's black panel, whatever the phone's colour scheme. The
 * shared "blue" and "on-blue" tokens are re-pointed here so buttons and the interest tiles inside pick
 * up yellow-on-black.
 */
const panelColours = { "--blue": "#000000", "--on-blue": "#fbed21", "--muted": "#b3b3b3" } as CSSProperties;

const STEPS = ["welcome", "who", "child", "interests", "pace"] as const;
type Step = (typeof STEPS)[number];

/**
 * The welcome flow: who's visiting (parent, student or industry professional, each with its own
 * follow-up), interests, then how long they have and where they came in. It builds the journey and
 * opens the 3D campus map. Every visitor picks interests before the map; Srishti parents can find
 * their child's project by name first, and it becomes a stop on their route.
 */
export function Onboarding() {
  const c = useCatalog();
  const s = useVisitor();
  const router = useRouter();
  const params = useSearchParams();
  const { setGate, buildJourney } = useActions();
  // The step lives in the address (/start?step=who), so the back button and the phone's back
  // gesture both go to the previous step. "swipe" is the old name for interests, still in old links.
  const asked = params.get("step");
  const step: Step = asked === "swipe" ? "interests" : STEPS.includes(asked as Step) ? (asked as Step) : "welcome";
  const setStep = (next: Step) => router.push(next === "welcome" ? "/start" : `/start?step=${next}`, { scroll: false });
  const back = () => router.back();
  const [prefs, setPrefs] = useState<Preferences>(s.prefs);
  // The child's project a Srishti parent found, kept for the route once interests are picked.
  const [child, setChild] = useState<string | null>(null);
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
  const go = async (p: Preferences, opts: { count?: number; first?: string; skipped?: boolean } = {}) => {
    setBusy(true);
    // Skipping leaves the gate unset on purpose: the map then asks "Where are you?" in one tap instead
    // of quietly starting the route from a gate the visitor may not have used.
    if (!opts.skipped && !visitorStore.get().gate && gates[0]) setGate(gates[0].id, false);
    await buildJourney(p, opts);
    router.push(opts.first ? `/map?to=${opts.first}` : "/map");
  };

  const steps = (
    <>
      {busy ? (
        <Frame label="Your route">
          <p className="font-display text-3xl">Planning your route…</p>
        </Frame>
      ) : step === "who" ? (
        <Who
          onNext={(id, mode) => {
            setPersona(id);
            if (mode !== "child") setChild(null);
            setStep(mode === "child" ? "child" : "interests");
          }}
          onBack={back}
          onSkip={() => {
            setPersona(null);
            setChild(null);
            setStep("interests");
          }}
        />
      ) : step === "child" ? (
        <FindChild
          onBack={back}
          onExplore={() => setStep("interests")}
          onPick={(projectId) => {
            setChild(projectId);
            setStep("interests");
          }}
        />
      ) : step === "interests" ? (
        <Frame label="A day of discovery" step={1} onBack={back}>
          <button className={`${textBtn} mb-3`} onClick={() => setStep("who")}>
            Change who&apos;s visiting
          </button>
          <Title lead="Follow your" word="curiosity." />
          <Intro>{persona?.intro ?? "There’s a lot to see. Let’s find your kind of thing."}</Intro>
          {child && (
            <p className="-mt-3 mb-6 rounded-card border border-line bg-panel px-4 py-3 text-sm">
              <b>{c.byId.get(child)?.title ?? "Your child’s project"}</b> is on your route. Pick what else you&apos;d
              like to see.
            </p>
          )}
          <InterestPicker
            initial={prefs}
            title={persona?.q ?? "What draws you in?"}
            onDone={(p) => {
              setPrefs(p);
              setStep("pace");
            }}
          />
        </Frame>
      ) : (
        <Pace
          gates={gates}
          gate={s.gate}
          onPick={(id) => setGate(id, false)}
          onBack={back}
          onDone={(count) => void go(prefs, { count, first: child ?? undefined })}
        />
      )}
    </>
  );

  if (step !== "welcome" || busy)
    return (
      <div
        ref={panel}
        className="fixed inset-0 z-50 overflow-auto bg-bg"
        role="dialog"
        aria-modal="true"
        aria-label="Welcome"
      >
        {steps}
      </div>
    );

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
        <SmiLogo className="w-[min(280px,70vw)] self-start" />
        <Logo tone="dark" className="mt-4 w-[min(420px,82vw)]" priority />
        <p className="eyebrow text-yellow">SMI Projects Exhibition · 18–19 December · 10 AM – 4 PM</p>
        <h1 className="text-[clamp(44px,9vw,96px)]">
          Welcome to <span className="highlight">Interpretations</span>
        </h1>
        <p className="max-w-[44ch] text-[19px]">
          {c.projects.length} projects are showing work across the campus. Seeing them all takes a whole day, so tell us
          what you&apos;re into and we&apos;ll plan seven stops for you. In a hurry? Skip the questions and we&apos;ll
          pick a mix for you.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            autoFocus
            className={`${onBlueBtn} border-yellow bg-yellow text-fixed-ink`}
            onClick={() => setStep("who")}
          >
            Get started
          </button>
          {!s.onboarded && (
            <button className={`${onBlueBtn} border-white text-white`} onClick={() => void go({}, { skipped: true })}>
              Skip the questions
            </button>
          )}
          {s.onboarded && (
            <button className={`${onBlueBtn} border-white text-white`} onClick={() => router.push("/")}>
              Back to my plan
            </button>
          )}
        </div>
      </div>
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
  onBack,
  onNext,
  onSkip,
}: {
  onBack: () => void;
  onNext: (id: PersonaId, mode: "child" | "explore") => void;
  onSkip: () => void;
}) {
  const [group, setGroup] = useState<VisitorGroup | null>(null);
  const [persona, setPersona] = useState<PersonaId | null>(null);
  const [mode, setMode] = useState<"child" | "explore" | null>(null);
  const chosen: PersonaId | null = group === "industry" ? "industry" : persona;
  const ready = chosen !== null && (chosen !== "srishti-parent" || mode !== null);

  return (
    <Frame label="Welcome" step={0} onBack={onBack}>
      <Title lead="Who’s" word="visiting?" />
      <Intro>Tell us a little about you. We&apos;ll shape the guide around your visit.</Intro>
      <Label id="who-as" title="I’m visiting as a…" hint="Pick the one that fits best." />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-[9px]" role="group" aria-labelledby="who-as">
        {GROUPS.map(([id, label]) => {
          const on = group === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() => {
                if (group !== id) {
                  setGroup(id);
                  setPersona(null);
                  setMode(null);
                }
              }}
              className={`${cardClass(on)} min-h-[62px] items-center gap-2.5 p-3 sm:min-h-[104px] sm:flex-col sm:items-start`}
            >
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                className="size-[30px] flex-none"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.7}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {GROUP_ICONS[id]}
              </svg>
              <span className="flex-1 text-[15px] leading-tight font-medium">{label}</span>
              <span className="sm:absolute sm:top-2.5 sm:right-2.5">
                <Check on={on} />
              </span>
            </button>
          );
        })}
      </div>
      {group === "parent" && (
        <Sub title="Which describes you?">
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
        </Sub>
      )}
      {persona === "srishti-parent" && (
        <Sub title="How would you like to start?">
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
        </Sub>
      )}
      {group === "student" && (
        <Sub title="Which describes you?">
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
        </Sub>
      )}
      <button className={`${textBtn} mt-2`} onClick={onSkip}>
        Skip this step
      </button>
      <Footer status={chosen ? `Visiting as: ${PERSONAS[chosen].label}` : "Pick one above, or skip this step."}>
        <button className={primaryBtn} disabled={!ready} onClick={() => chosen && onNext(chosen, mode ?? "explore")}>
          {chosen ? `Continue as ${PERSONAS[chosen].label}` : "Continue"}
        </button>
      </Footer>
    </Frame>
  );
}

function Sub({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-[22px]" role="group" aria-label={title}>
      <h3 className="mb-3 font-condensed text-[22px] font-bold">{title}</h3>
      {children}
    </div>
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
    <Frame label="Set your pace" step={2} onBack={onBack}>
      <Title lead="Make a little" word="time for it." />
      <Intro>A few stops, or a proper wander?</Intro>
      <Label id="pace-q" title="How long do you have?" />
      <div role="radiogroup" aria-labelledby="pace-q" className="flex flex-col">
        {PACES.map((p) => (
          <Choice
            key={p.stops}
            role="radio"
            title={p.title}
            line={p.line}
            pressed={count === p.stops}
            onClick={() => setCount(p.stops)}
          />
        ))}
      </div>
      <label className="mt-5 flex flex-col">
        <span className="mb-3 font-condensed text-[27px] leading-none font-bold">Where are you starting?</span>
        <select
          value={start}
          onChange={(e) => onPick(e.target.value)}
          className="min-h-12 rounded-card border border-line bg-bg px-3 text-ink"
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
      <p className="mt-3 text-[13px] text-muted">These are relaxed visit estimates. Stay longer wherever you like.</p>
      <Footer status={start ? "You can wander off the path." : "Pick your gate above to continue."}>
        <button className={primaryBtn} disabled={!start} onClick={() => onDone(count)}>
          Find my route
        </button>
      </Footer>
    </Frame>
  );
}
