"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { InterestPicker } from "@/components/InterestPicker";
import { Logo, SmiLogo } from "@/components/Brand";
import type { Preferences } from "@/lib/domain/types";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useActions, useVisitor } from "@/lib/visitor/hooks";
import { PERSONAS, type PersonaId, type VisitorGroup } from "@/lib/visitor/personas";
import { visitorStore } from "@/lib/visitor/state";
import { BackButton, Frame, Label, Title, textBtn } from "@/components/OnboardingParts";
import { useBack } from "@/lib/visitor/history";
import { FindChild } from "./FindChild";
import { ScrapbookIntro } from "./ScrapbookIntro";
import { CURATED_FLOW } from "@/lib/visitor/flow";

const onBlueBtn =
  "inline-flex min-h-11 items-center justify-center rounded-control border-2 font-condensed text-[17px] uppercase tracking-[0.05em] px-[18px] font-semibold";

/**
 * The welcome screens are always the brand's black panel, whatever the phone's colour scheme. The
 * shared "blue" and "on-blue" tokens are re-pointed here so buttons and the interest tiles inside pick
 * up yellow-on-black.
 */
const panelColours = { "--blue": "#000000", "--on-blue": "#fbed21", "--muted": "#b3b3b3" } as CSSProperties;

const STEPS = ["welcome", "scrapbook", "child", "interests"] as const;
type Step = (typeof STEPS)[number];

/** The three buttons on the welcome screen, and the persona each one sets. */
const GROUPS: { id: VisitorGroup; label: string; persona: PersonaId }[] = [
  { id: "parent", label: "Parent", persona: "prospective-parent" },
  { id: "student", label: "Student", persona: "srishti-student" },
  { id: "industry", label: "Industry professional", persona: "industry" },
];

/** How long the visitor has (curated test flow), and the stops that fit in it. */
const TIMES = [
  { minutes: 30, label: "30 min" },
  { minutes: 60, label: "60 min" },
  { minutes: 90, label: "90 min" },
  { minutes: 120, label: "120 min +" },
];

/**
 * The welcome flow, three taps to the map: who you are (one tap on the welcome screen), the disciplines
 * you want to see (tap one or more), then "Show my route", which builds a five-stop route and opens the
 * map. The map asks where you are only if a gate's QR code hasn't told it already. A Srishti parent can
 * detour to find their child's project by name; it becomes the first stop.
 */
export function Onboarding() {
  const c = useCatalog();
  const s = useVisitor();
  const router = useRouter();
  const params = useSearchParams();
  const { buildJourney } = useActions();
  // The step lives in the address (/start?step=interests), so the back button and the phone's back
  // gesture both go to the previous step. Old links (who, pace, swipe) land on the nearest step.
  const asked = params.get("step");
  const step: Step =
    asked === "swipe" || asked === "pace" ? "interests" : STEPS.includes(asked as Step) ? (asked as Step) : "welcome";
  const setStep = (next: Step) => router.push(next === "welcome" ? "/start" : `/start?step=${next}`, { scroll: false });
  const back = () => router.back();
  // The welcome's own back: to the screen before it in this tab, or to the plan if there is one.
  const leave = useBack(s.onboarded ? "/" : null);
  // The child's project a Srishti parent found, kept for the route once interests are picked.
  const [child, setChild] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // The test flow asks how long the visitor has; the plan gets that many stops.
  const [minutes, setMinutes] = useState(60);
  // Each step starts at the top of the panel, not where the last one was scrolled to.
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panel.current?.scrollTo(0, 0);
  }, [step]);
  const persona = s.persona ? PERSONAS[s.persona] : null;

  const setPersona = (id: PersonaId | null) => visitorStore.set((st) => ({ ...st, persona: id }));

  /**
   * Builds the journey and opens the map, on the child's project if there is one. The gate is left as
   * it is: set by a gate's QR code, or unset so the map asks "Where are you?" in one tap instead of
   * quietly starting the route from a gate the visitor may not have used.
   */
  const go = async (p: Preferences, first?: string) => {
    setBusy(true);
    await buildJourney(p, {
      count: CURATED_FLOW
        ? // As many stops as fit: each is a visit plus a short walk, so 30 min is two and 120 is seven.
          Math.max(2, Math.round(minutes / (c.settings.visitMinutes + 2)))
        : 5,
      first,
    });
    // The curated test flow opens on My plan, which says the stops were picked for you and leads to the map.
    if (CURATED_FLOW) {
      router.push("/");
      return;
    }
    router.push(first ? `/map?to=${first}` : "/map");
  };

  if (step !== "welcome" || busy)
    return (
      <div
        ref={panel}
        className="fixed inset-0 z-50 overflow-auto bg-bg"
        role="dialog"
        aria-modal="true"
        aria-label="Welcome"
      >
        {busy ? (
          <Frame label="Your route">
            <p className="font-display text-3xl">Planning your route…</p>
          </Frame>
        ) : step === "scrapbook" ? (
          <ScrapbookIntro
            onBack={back}
            onChoose={(on) => {
              visitorStore.set((st) => ({ ...st, badges: on }));
              setStep("interests");
            }}
          />
        ) : step === "child" ? (
          <FindChild
            onBack={back}
            onExplore={() => setStep("interests")}
            onPick={(projectId) => {
              setPersona("srishti-parent");
              setChild(projectId);
              setStep("interests");
            }}
          />
        ) : (
          <Frame label="What to see" step={1} steps={2} onBack={back}>
            <div className="mb-8">
              <Title lead="Choose your" word="journey." />
            </div>
            {child && (
              <p className="mb-6 rounded-card border border-line bg-panel px-4 py-3 text-sm">
                <b>{c.byId.get(child)?.title ?? "Your child’s project"}</b> is your first stop. Pick what else
                you&apos;d like to see.
              </p>
            )}
            <InterestPicker
              initial={s.prefs}
              title={persona?.q ?? "What do you want to see?"}
              onDone={(p) => void go(p, child ?? undefined)}
              {...(CURATED_FLOW && {
                cta: "Show my curated plan",
                mixCta: "Show my curated plan",
                before: (
                  <div className="mb-8">
                    <Label id="time-q" title="How long do you have?" hint="We’ll fit the plan to it." />
                    <div role="radiogroup" aria-labelledby="time-q" className="grid grid-cols-4 gap-2">
                      {TIMES.map((t) => (
                        <button
                          key={t.minutes}
                          type="button"
                          role="radio"
                          aria-checked={minutes === t.minutes}
                          onClick={() => setMinutes(t.minutes)}
                          className={`min-h-12 rounded-card border px-1 font-condensed text-[17px] font-semibold whitespace-nowrap transition-[background-color,transform] duration-150 ease-out active:scale-[.97] ${
                            minutes === t.minutes
                              ? "border-fixed-ink bg-yellow text-fixed-ink"
                              : "border-line bg-bg text-ink"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ),
              })}
            />
            {persona?.group === "parent" && !child && (
              <button className={`${textBtn} mt-4`} onClick={() => setStep("child")}>
                Is your child exhibiting? Find their project by name
              </button>
            )}
          </Frame>
        )}
      </div>
    );

  return (
    <div
      ref={panel}
      className="fixed inset-0 z-50 overflow-x-hidden overflow-y-auto bg-fixed-ink text-white"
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
        <div className="flex items-center gap-3">
          {leave.canGoBack && !CURATED_FLOW && (
            <BackButton
              onClick={leave.back}
              className="size-10 !border-white/40 !text-white hover:!border-yellow hover:!bg-yellow hover:!text-fixed-ink md:size-11"
            />
          )}
          <SmiLogo className="w-[min(240px,60vw)]" />
        </div>
        <Logo tone="dark" className="mt-2 w-[min(360px,74vw)]" priority />
        {/* Two lines on a phone, so the time never wraps onto a line of its own after a stray dot. */}
        <p className="eyebrow flex flex-col text-yellow sm:flex-row sm:gap-[0.6em]">
          <span>Interim · SMI Projects Exhibition</span>
          <span>
            <span className="hidden sm:inline">· </span>18–19 December · 10 AM – 4 PM
          </span>
        </p>
        <h1 className="text-[clamp(40px,8vw,88px)]">
          Who&apos;s <span className="highlight">visiting?</span>
        </h1>
        <p className="max-w-[44ch] text-[18px]">
          Interim is one of the exhibitions of Interpretations 2026: {c.projects.length} projects across the campus.
          Tell us who you are and what you want to see, and we&apos;ll map a route.
        </p>
        <div
          className="grid max-w-[760px] grid-cols-1 gap-2 sm:grid-cols-3"
          role="group"
          aria-label="I’m visiting as a"
        >
          {GROUPS.map((g) => (
            <button
              key={g.id}
              className={`${onBlueBtn} min-h-14 border-yellow bg-yellow whitespace-nowrap text-fixed-ink transition-transform duration-150 ease-out active:scale-[.97]`}
              onClick={() => {
                setPersona(g.persona);
                // Students first see what the digital scrapbook is, and choose whether to collect.
                setStep(g.id === "student" ? "scrapbook" : "interests");
              }}
            >
              {g.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-x-5">
          {CURATED_FLOW ? (
            <button
              className={`${textBtn} text-white`}
              onClick={() => {
                setPersona(null);
                setStep("interests");
              }}
            >
              Skip, go straight to what&apos;s on
            </button>
          ) : !s.onboarded ? (
            <button className={`${textBtn} text-white`} onClick={() => void go({})}>
              Skip, just show me the map
            </button>
          ) : null}
          {!s.onboarded ? null : (
            <button className={`${textBtn} text-white`} onClick={() => router.push("/")}>
              Back to my plan
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
