"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { InterestPicker } from "@/components/InterestPicker";
import { Logo } from "@/components/Brand";
import type { Preferences } from "@/lib/domain/types";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { badgesOn, useActions, useVisitor } from "@/lib/visitor/hooks";
import { PERSONAS, type PersonaId, type VisitorGroup } from "@/lib/visitor/personas";
import { visitorStore } from "@/lib/visitor/state";
import { BackButton, Frame, Label, ShowTintContext, Title, textBtn } from "@/components/OnboardingParts";
import { backOr, useBack } from "@/lib/visitor/history";
import { FindChild } from "./FindChild";
import { ShowHeroArt, ShowWordmark, notePreview } from "./ShowHero";
import { SignInStep } from "./SignInStep";
import { ScrapbookIntro } from "./ScrapbookIntro";
import { CURATED_FLOW } from "@/lib/visitor/flow";
import { JOURNEY_LENGTH } from "@/lib/domain/curation";
import { EXHIBITIONS, EXHIBITION_BY_ID, type ExhibitionId } from "@/lib/domain/exhibitions";

const onBlueBtn =
  "inline-flex min-h-11 items-center justify-center rounded-control border-2 font-condensed text-[15px] uppercase tracking-[0.05em] px-4 font-semibold sm:text-[17px] sm:px-[18px]";

/**
 * The welcome screens are always the brand's black panel, whatever the phone's colour scheme. The
 * shared "blue" and "on-blue" tokens are re-pointed here so buttons and the interest tiles inside pick
 * up yellow-on-black.
 */
const panelColours = { "--blue": "#000000", "--on-blue": "#fbed21", "--muted": "#b3b3b3" } as CSSProperties;

const STEPS = ["welcome", "who", "scrapbook", "child", "signin", "interests"] as const;
type Step = (typeof STEPS)[number];

/** The two buttons on "Who's visiting?", and the persona each one sets. */
const GROUPS: { id: VisitorGroup; label: string; persona: PersonaId }[] = [
  { id: "guest", label: "Guest", persona: "guest" },
  { id: "learner", label: "Learner", persona: "srishti-student" },
];

/** How long the visitor has (curated test flow), and the stops that fit in it. */
const TIMES = [
  { minutes: 30, label: "30 min" },
  { minutes: 60, label: "60 min" },
  { minutes: 90, label: "90 min" },
  { minutes: 120, label: "120 min +" },
];

/**
 * The welcome flow, four taps to the map: which of the three shows you came for (the Interpretations
 * 2026 welcome screen), who you are (Guest or Learner), the disciplines you want to see (tap one or
 * more), then "Show my route", which builds a seven-stop route from that show and opens the map. The map
 * asks where you are only if a gate's QR code hasn't told it already. A guest can detour to find a
 * student's project by name; it becomes the first stop.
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
  const show = s.exhibition ? EXHIBITION_BY_ID.get(s.exhibition) : undefined;
  const step: Step =
    asked === "swipe" || asked === "pace"
      ? "interests"
      : asked === "concept"
        ? "who"
        : STEPS.includes(asked as Step)
          ? (asked as Step)
          : "welcome";
  const setStep = (next: Step) => router.push(next === "welcome" ? "/start" : `/start?step=${next}`, { scroll: false });
  // The digital scrapbook (badges) is an Interim thing: Interlude and Intersections learners skip it.
  const hasScrapbook = !s.exhibition || s.exhibition === "interim";
  // The step before this one, for when the browser won't go back (see backOr).
  const before: Record<Step, string> = {
    welcome: "/start",
    who: "/start",
    scrapbook: "/start?step=who",
    child: "/start?step=who",
    signin:
      s.persona === "srishti-student" && hasScrapbook
        ? "/start?step=scrapbook"
        : s.persona === "srishti-parent"
          ? "/start?step=child"
          : "/start?step=who",
    interests:
      s.persona === "srishti-student" && hasScrapbook
        ? "/start?step=scrapbook"
        : s.persona === "srishti-parent"
          ? "/start?step=child"
          : "/start?step=who",
  };
  if (s.signinDone) before.interests = "/start?step=signin";
  const back = () => backOr(router, before[step]);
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
  // The welcome is two screens: the introduction, then the three shows, which rise in as the second
  // screen scrolls into view. The background lines slide with the scroll, leading the eye down.
  const pick = useRef<HTMLElement>(null);
  const [pickIn, setPickIn] = useState(false);
  const [scrolled, setScrolled] = useState(0);
  useEffect(() => {
    if (step !== "welcome") return;
    const root = panel.current;
    const target = pick.current;
    if (!root || !target) return;
    const seen = new IntersectionObserver(([e]) => e.isIntersecting && setPickIn(true), { root, threshold: 0.2 });
    seen.observe(target);
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setScrolled(Math.min(1, root.scrollTop / Math.max(1, root.clientHeight))));
    };
    root.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      seen.disconnect();
      root.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [step]);
  const persona = s.persona ? PERSONAS[s.persona] : null;

  const setPersona = (id: PersonaId | null) => visitorStore.set((st) => ({ ...st, persona: id }));
  const setExhibition = (id: ExhibitionId | null) => visitorStore.set((st) => ({ ...st, exhibition: id }));

  /**
   * The ink drop: a ring where the card was tapped, then the show's colour spreads from there until
   * it fills the screen, and fades to open "Who's visiting?" with the show's name falling in where
   * the Interpretations logo was. Keyboard taps start from the card's centre. The drop is big enough
   * to reach the farthest corner.
   */
  // The concept note opens at four lines; each show starts closed again.
  const [noteOpen, setNoteOpen] = useState(false);
  const [drop, setDrop] = useState<{ x: number; y: number; r: number; bg: string } | null>(null);
  const pickShow = (id: ExhibitionId, e: MouseEvent<HTMLButtonElement>) => {
    // The show changes once the drop has covered the screen, so the page under it doesn't flick
    // to the new colour early when switching from one show to another.
    const open = () => {
      setNoteOpen(false);
      setExhibition(id);
      setStep("who");
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return open();
    // From one show to another, no splash: the colour cross-fades and the new show's artwork rises in.
    if (step === "who") {
      open();
      panel.current?.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const box = e.currentTarget.getBoundingClientRect();
    const tapped = e.clientX || e.clientY;
    const x = tapped ? e.clientX : box.left + box.width / 2;
    const y = tapped ? e.clientY : box.top + box.height / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 8;
    setDrop({ x, y, r, bg: EXHIBITION_BY_ID.get(id)!.bg });
    setTimeout(open, 720);
    setTimeout(() => setDrop(null), 1600);
  };
  /** All three shows along the bottom as ghost buttons, the one you're in marked: one tap to move between them. */
  const switcher = show && (
    <nav aria-label="Switch exhibition" className="flex flex-wrap items-center justify-center gap-2">
      {EXHIBITIONS.map((e) => {
        const on = e.id === show.id;
        return (
          <button
            key={e.id}
            type="button"
            aria-label={on ? `${e.name}, the exhibition you're viewing` : `Switch to ${e.name}`}
            aria-current={on ? "true" : undefined}
            onClick={(ev) => !on && pickShow(e.id, ev)}
            className={`min-h-11 rounded-control border-2 px-3 pt-1.5 pb-1 font-display text-[19px] leading-none transition-[background-color,border-color,color,transform] duration-500 ease-out active:scale-[.96] md:text-[22px] ${
              on
                ? "border-white bg-white/15 text-yellow"
                : "border-white/55 bg-transparent text-white hover:border-white"
            }`}
          >
            {e.name}
          </button>
        );
      })}
    </nav>
  );
  const ink = drop && (
    <div aria-hidden>
      <i className="ink-ring" style={{ left: drop.x, top: drop.y }} />
      <i
        className="ink-blob"
        style={{
          left: drop.x - drop.r,
          top: drop.y - drop.r,
          width: drop.r * 2,
          height: drop.r * 2,
          background: drop.bg,
        }}
      />
    </div>
  );

  /**
   * Builds the journey and opens the map, on the child's project if there is one. The gate is left as
   * it is: set by a gate's QR code, or unset so the map asks "Where are you?" in one tap instead of
   * quietly starting the route from a gate the visitor may not have used.
   */
  const go = async (p: Preferences, first?: string, stops?: number) => {
    setBusy(true);
    await buildJourney(p, {
      count: stops
        ? stops
        : CURATED_FLOW
          ? // As many stops as fit: each is a visit plus a short walk, so 30 min is two and 120 is seven.
            Math.max(2, Math.round(minutes / (c.settings.visitMinutes + 2)))
          : JOURNEY_LENGTH,
      first,
    });
    // The curated test flow opens on My plan, which says the stops were picked for you and leads to the map.
    if (CURATED_FLOW) {
      router.push("/");
      return;
    }
    router.push(first ? `/map?to=${first}` : "/map");
  };

  // Interlude has three classes, so there is nothing to choose between: its visitors skip the
  // journey screen and get a route through all of them.
  const routeAll = s.exhibition === "interlude";
  const pickInterests = () => (routeAll ? void go({}, undefined, c.projects.length) : setStep("interests"));
  // Sign-in is a step of its own, once: Google, an email link, or skip without giving an email.
  const toInterests = () => (s.signinDone ? pickInterests() : setStep("signin"));

  if ((step !== "welcome" && step !== "who") || busy)
    return (
      <ShowTintContext.Provider value={show}>
        <div
          ref={panel}
          className="fixed inset-0 z-50 overflow-x-hidden overflow-y-auto bg-bg"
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
                toInterests();
              }}
            />
          ) : step === "child" ? (
            <FindChild
              onBack={back}
              onExplore={toInterests}
              onPick={(projectId) => {
                setPersona("srishti-parent");
                setChild(projectId);
                toInterests();
              }}
            />
          ) : step === "signin" ? (
            <SignInStep
              badges={hasScrapbook && badgesOn(s)}
              next="/start?step=interests"
              onBack={back}
              onDone={pickInterests}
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
                            className={`min-h-11 rounded-card border px-1 font-condensed text-[15px] font-semibold sm:min-h-12 sm:text-[17px] whitespace-nowrap transition-[background-color,transform] duration-150 ease-out active:scale-[.97] ${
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
              {persona?.group === "guest" && !child && (
                <button className={`${textBtn} mt-4`} onClick={() => setStep("child")}>
                  Know someone exhibiting? Find their project by name
                </button>
              )}
            </Frame>
          )}
        </div>
      </ShowTintContext.Provider>
    );

  const skipLinks = (
    <div className="flex flex-wrap justify-center gap-x-5">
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
  );

  // Inside a show, the whole screen takes its colour, with its poster artwork across the top.
  const tint = step === "who" ? show : undefined;
  const backBtn =
    "absolute top-0 left-0 z-10 size-10 !border-white/40 !text-white hover:!border-yellow hover:!bg-yellow hover:!text-fixed-ink md:size-11";
  // On Interim's white name ink the theme line reads in the brand yellow, as on its artboard.
  const themeInk = show ? (show.name_ink.toUpperCase() === "#FFFFFF" ? "var(--yellow)" : show.name_ink) : undefined;
  const note = show ? notePreview(show.concept.join(" ")) : undefined;
  return (
    <div
      ref={panel}
      className="fixed inset-0 z-50 overflow-x-hidden overflow-y-auto bg-fixed-ink text-white transition-[background-color] duration-700 ease-out"
      style={tint ? { ...panelColours, background: tint.bg } : panelColours}
      role="dialog"
      aria-modal="true"
      aria-label="Welcome"
    >
      {!tint && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 overflow-hidden"
          style={{ transform: `translateY(${-scrolled * 18}vh)`, transition: "transform 120ms linear" }}
        >
          <div className="brand-lines lines-drift absolute top-[-10%] right-[-35%] h-[75vh] w-[130vw] max-w-[1100px] rotate-[-8deg] text-yellow opacity-30 md:right-[-10%]" />
        </div>
      )}
      <div
        className={`relative mx-auto flex min-h-full max-w-[980px] flex-col items-center text-center px-[max(4vw,16px)] ${step === "who" ? "pb-28" : ""}`}
      >
        {step === "who" && show ? (
          <>
            <ShowHeroArt key={`art-${show.id}`} show={show} />
            <div className="relative w-full pt-[clamp(16px,4vw,40px)]">
              <BackButton onClick={back} className={backBtn} />
            </div>
            {/* The show's own title block, centred on its artwork. */}
            <div
              key={`title-${show.id}`}
              className="rise-in relative flex min-h-[46svh] flex-col items-center justify-center gap-1 pt-6"
            >
              <p className="font-condensed text-[15px] font-semibold tracking-[0.06em] sm:text-[18px]">
                18–19 December <span className="mx-2 opacity-80">|</span> 10 AM – 4 PM
              </p>
              <ShowWordmark show={show} className="mt-1" />
              <p className="font-condensed text-[15px] font-semibold tracking-[0.12em] sm:text-[18px]">
                SMI Projects Exhibition {show.cohort}
              </p>
            </div>
            {/* The concept note on plain ground, whole sentences only until Read more. */}
            <div
              key={`note-${show.id}`}
              className="rise-in relative mt-[3svh] w-full max-w-[42ch] text-[15px] leading-[1.5] sm:text-[17px]"
              style={{ "--d": "0.08s" } as CSSProperties}
            >
              <p className="font-semibold" style={{ color: themeInk }}>
                {show.theme}
              </p>
              <div id="concept-note" className={noteOpen ? "mt-1 space-y-3 text-left" : "mt-1"}>
                {noteOpen ? show.concept.map((para, i) => <p key={i}>{para}</p>) : <p>{note?.preview}</p>}
              </div>
              {(note?.more || noteOpen) && (
                <button
                  type="button"
                  aria-expanded={noteOpen}
                  aria-controls="concept-note"
                  onClick={() => setNoteOpen((o) => !o)}
                  className="mt-1 min-h-11 font-bold underline-offset-4 hover:underline"
                >
                  {noteOpen ? "Read less" : "Read more…"}
                </button>
              )}
            </div>
            <h1 className="relative mt-[4svh] text-[clamp(32px,7vw,60px)]">Who&apos;s visiting?</h1>
            <div
              className="relative mt-4 grid w-full max-w-[440px] grid-cols-2 gap-3 sm:gap-4"
              role="group"
              aria-label="I’m visiting as a"
            >
              {GROUPS.map((g) => (
                <button
                  key={g.id}
                  className={`${onBlueBtn} min-h-12 rounded-[3px] border-white bg-white whitespace-nowrap text-fixed-ink transition-transform duration-150 ease-out active:scale-[.97] sm:min-h-14`}
                  onClick={() => {
                    setPersona(g.persona);
                    // Interim learners first see what the digital scrapbook is, and choose whether to
                    // collect. The other shows have no scrapbook (see badgesOn).
                    if (g.id === "learner" && hasScrapbook) setStep("scrapbook");
                    else toInterests();
                  }}
                >
                  {g.label}
                </button>
              ))}
            </div>
            <div className="relative mt-3">{skipLinks}</div>
          </>
        ) : (
          <>
            {/* First screen: the institute, the Interpretations logo and what the three shows are. */}
            <section className="relative flex min-h-[100svh] w-full flex-col items-center justify-center gap-5 py-12">
              {leave.canGoBack && !CURATED_FLOW && (
                <BackButton onClick={leave.back} className={`${backBtn} !top-[clamp(16px,4vw,40px)]`} />
              )}
              {/* eslint-disable-next-line @next/next/no-img-element -- a small static brand file */}
              <img
                src="/brand/smi-logo-on-dark.png"
                alt="Srishti Manipal Institute of Art, Design and Technology, Bengaluru"
                width={750}
                height={140}
                className="h-auto w-[min(280px,72vw)]"
              />
              <Logo tone="dark" className="mt-4 w-[min(440px,82vw)]" priority />
              <p className="eyebrow flex flex-col items-center text-yellow sm:flex-row sm:gap-[0.6em]">
                <span>SMI Projects Exhibition</span>
                <span>
                  <span className="hidden sm:inline">· </span>18–19 December · 10 AM – 4 PM
                </span>
              </p>
              <p className="max-w-[40ch] text-[15px] leading-[1.55] sm:text-[17px]">
                SMI Interpretations 2026 is a culminating exhibition bringing together diverse explorations in art and
                design across three interconnected strands: Interim, featuring 30 artistic projects responding to the
                curatorial theme, Out of One&rsquo;s Place; Interlude, contemplating the idea of Liminal Space; and
                Intersections, exploring Land and Water Ecologies. We invite you eagerly to experience, engage and
                interpret!
              </p>
              <button
                type="button"
                onClick={() => pick.current?.scrollIntoView({ behavior: "smooth" })}
                className="mt-4 flex min-h-11 flex-col items-center gap-2 font-condensed text-[13px] font-semibold tracking-[0.2em] text-yellow uppercase transition-opacity duration-300"
                style={{ opacity: 1 - scrolled * 2 }}
              >
                Pick your exhibition
                <span aria-hidden className="scroll-cue relative block h-10 w-px overflow-hidden bg-yellow/30" />
              </button>
            </section>
            {/* Second screen: the three shows rise in one after another as it scrolls into view. */}
            <section
              ref={pick}
              id="pick"
              className="relative flex min-h-[100svh] w-full flex-col items-center justify-center gap-4 py-12 sm:gap-5"
            >
              <h1 className={`reveal text-[clamp(30px,6vw,52px)] ${pickIn ? "is-in" : ""}`}>Which exhibition?</h1>
              <div className="grid w-full gap-3 lg:grid-cols-3" role="group" aria-label="I’m here for">
                {EXHIBITIONS.map((e, i) => (
                  <button
                    key={e.id}
                    type="button"
                    aria-label={`${e.name}: ${e.theme}`}
                    onClick={(ev) => pickShow(e.id, ev)}
                    className={`reveal relative flex min-h-[88px] flex-col items-center justify-center overflow-hidden rounded-card p-3 text-center active:scale-[.98] sm:min-h-[112px] sm:p-5 lg:min-h-[180px] ${pickIn ? "is-in" : ""}`}
                    style={{ background: e.bg, color: e.ink, "--i": i + 1 } as CSSProperties}
                  >
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0 bg-cover bg-center"
                      style={{ backgroundImage: `url(${e.texture})`, mixBlendMode: e.texture_blend }}
                    />
                    {/* A soft wash of the card colour behind the words, so they stay readable on the texture. */}
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background: `radial-gradient(ellipse 58% 52% at center, ${e.bg}e6 35%, ${e.bg}00 100%)`,
                      }}
                    />
                    <span
                      className="relative font-display text-[36px] leading-[0.9] sm:text-[44px] lg:text-[clamp(44px,4.4vw,58px)]"
                      style={{ color: e.name_ink }}
                    >
                      {e.name}
                    </span>
                    <span className="relative mt-2 font-condensed text-[15px] leading-tight font-semibold sm:mt-3 sm:text-[17px]">
                      {e.theme}
                    </span>
                  </button>
                ))}
              </div>
              <div className={`reveal ${pickIn ? "is-in" : ""}`} style={{ "--i": 4 } as CSSProperties}>
                {skipLinks}
              </div>
            </section>
          </>
        )}
      </div>
      {/* The three shows sit pinned along the bottom, clear of the notch and the home indicator. */}
      {step === "who" && switcher && (
        // A solid band in the show colour, so the buttons scroll under it rather than showing through.
        <div
          className="fixed inset-x-0 bottom-0 z-10 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] shadow-[0_-12px_16px_-4px_var(--band)] transition-[background-color] duration-700 ease-out"
          style={tint ? ({ background: tint.bg, "--band": tint.bg } as CSSProperties) : undefined}
        >
          {switcher}
        </div>
      )}
      {ink}
    </div>
  );
}
