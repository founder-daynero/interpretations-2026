"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { InterestPicker } from "@/components/InterestPicker";
import { Logo, SmiLogo } from "@/components/Brand";
import type { Preferences } from "@/lib/domain/types";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { badgesOn, useActions, useVisitor } from "@/lib/visitor/hooks";
import { PERSONAS, type PersonaId, type VisitorGroup } from "@/lib/visitor/personas";
import { visitorStore } from "@/lib/visitor/state";
import { BackButton, Frame, Label, ShowTexture, ShowTintContext, Title, textBtn } from "@/components/OnboardingParts";
import { backOr, useBack } from "@/lib/visitor/history";
import { FindChild } from "./FindChild";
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
    const box = e.currentTarget.getBoundingClientRect();
    const tapped = e.clientX || e.clientY;
    const x = tapped ? e.clientX : box.left + box.width / 2;
    const y = tapped ? e.clientY : box.top + box.height / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 8;
    setDrop({ x, y, r, bg: EXHIBITION_BY_ID.get(id)!.bg });
    setTimeout(open, 720);
    setTimeout(() => setDrop(null), 1600);
  };
  /** The other two shows, one tap away once you're inside one: no need to go back to the picker. */
  const switcher = show && (
    <nav aria-label="Switch exhibition" className="flex flex-wrap items-center justify-center gap-2">
      {EXHIBITIONS.filter((e) => e.id !== show.id).map((e) => (
        <button
          key={e.id}
          type="button"
          aria-label={`Switch to ${e.name}`}
          onClick={(ev) => pickShow(e.id, ev)}
          className="relative isolate min-h-11 overflow-hidden rounded-control px-3 pt-1.5 pb-1 font-display text-[20px] leading-none ring-1 ring-white/30 transition-transform duration-150 ease-out active:scale-[.96] md:text-[24px]"
          style={{ background: e.bg, color: e.name_ink }}
        >
          {/* Each show's own poster texture, as on its card in the picker, with a wash so the name reads. */}
          <ShowTexture tint={e} />
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{ background: `radial-gradient(ellipse 80% 70% at center, ${e.bg}d9 30%, ${e.bg}33 100%)` }}
          />
          <span className="relative">{e.name}</span>
        </button>
      ))}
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

  // Inside a show, the whole screen takes its colour: the drop's colour stays, its poster texture fills the background,
  // and the small type switches to the show's own name and text colours.
  const tint = step === "who" ? show : undefined;
  return (
    <div
      ref={panel}
      className="fixed inset-0 z-50 overflow-x-hidden overflow-y-auto bg-fixed-ink text-white"
      style={tint ? { ...panelColours, background: tint.bg } : panelColours}
      role="dialog"
      aria-modal="true"
      aria-label="Welcome"
    >
      {tint ? (
        // Inside a show, its own poster texture fills the screen, as on its card in the picker, drifting slowly.
        <>
          <div
            aria-hidden
            className="lines-drift pointer-events-none fixed -inset-[6%] bg-cover bg-center"
            style={{ backgroundImage: `url(${tint.texture})`, mixBlendMode: tint.texture_blend }}
          />
          <div
            aria-hidden
            className="pointer-events-none fixed inset-0"
            style={{ background: `radial-gradient(ellipse 70% 60% at center, ${tint.bg}b3 30%, ${tint.bg}00 100%)` }}
          />
        </>
      ) : (
        <div
          aria-hidden
          className="brand-lines lines-drift fixed top-[-10%] right-[-35%] h-[75vh] w-[130vw] max-w-[1100px] rotate-[-8deg] text-yellow opacity-30 md:right-[-10%]"
        />
      )}
      <div
        className={`relative mx-auto flex min-h-full max-w-[980px] flex-col items-center gap-4 text-center sm:gap-5 px-[max(4vw,16px)] pt-[clamp(20px,4vw,48px)] ${step === "who" ? "pb-28" : "pb-[clamp(20px,4vw,48px)]"}`}
      >
        <div className="relative flex w-full items-center justify-center gap-3">
          {step === "who" ? (
            <BackButton
              onClick={back}
              className="absolute left-0 size-10 !border-white/40 !text-white hover:!border-yellow hover:!bg-yellow hover:!text-fixed-ink md:size-11"
            />
          ) : (
            leave.canGoBack &&
            !CURATED_FLOW && (
              <BackButton
                onClick={leave.back}
                className="absolute left-0 size-10 !border-white/40 !text-white hover:!border-yellow hover:!bg-yellow hover:!text-fixed-ink md:size-11"
              />
            )
          )}
          <SmiLogo className="w-[min(240px,60vw)]" />
        </div>
        {step === "who" && show ? (
          // Inside a show, its name takes the logo's place, falling in letter by letter as the drop clears.
          <p
            key={show.id}
            className="mt-2 rotate-[-1.5deg] font-display text-[clamp(64px,15vw,140px)] leading-none"
            style={{ color: show.name_ink }}
          >
            {/* One word for screen readers; the falling letters are drawn separately. */}
            <span className="sr-only">{show.name}</span>
            <span aria-hidden>
              {[...show.name].map((ch, i) => (
                <span key={i} className="drop-l" style={{ "--i": i } as CSSProperties}>
                  {ch}
                </span>
              ))}
            </span>
          </p>
        ) : (
          <Logo tone="dark" className="mt-2 w-[min(360px,74vw)]" priority />
        )}
        {/* Two lines on a phone, so the time never wraps onto a line of its own after a stray dot. */}
        <p
          className="eyebrow flex flex-col items-center text-yellow sm:flex-row sm:gap-[0.6em]"
          style={tint ? { color: tint.name_ink } : undefined}
        >
          <span>SMI Projects Exhibition</span>
          <span>
            <span className="hidden sm:inline">· </span>18–19 December · 10 AM – 4 PM
          </span>
        </p>
        {step === "welcome" ? (
          <>
            <h1 className="text-[clamp(40px,8vw,88px)]">
              Which <span className="highlight">exhibition?</span>
            </h1>
            <p className="max-w-[44ch] text-[16px] sm:text-[18px]">
              Three shows share the campus this year. Pick the one you came for and we&apos;ll map a route through it.
            </p>
            <div className="grid w-full gap-3 lg:grid-cols-3" role="group" aria-label="I’m here for">
              {EXHIBITIONS.map((e) => {
                return (
                  <button
                    key={e.id}
                    type="button"
                    aria-label={`${e.name}: ${e.theme}`}
                    onClick={(ev) => pickShow(e.id, ev)}
                    className="relative flex min-h-[88px] flex-col items-center justify-center overflow-hidden rounded-card p-3 text-center transition-transform duration-150 ease-out active:scale-[.98] sm:min-h-[112px] sm:p-5 lg:min-h-[180px]"
                    style={{ background: e.bg, color: e.ink }}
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
                );
              })}
            </div>
            {skipLinks}
          </>
        ) : (
          <>
            {show && (
              // The concept note: three lines to start with; Read more opens it in its paragraphs.
              // White on a deeper shade of the show colour, so the drifting lines never run behind the words
              // (white on the bare show colour is only about 4:1, and the lines cut through it).
              <div
                key={show.id}
                className="w-full max-w-[60ch] rounded-2xl px-5 py-4 text-[15px] leading-[1.55] font-medium text-white"
                style={{ background: `color-mix(in srgb, #0F1238 30%, ${show.bg})` }}
              >
                <p
                  className="mb-2 font-condensed text-[15px] font-semibold tracking-[0.08em] uppercase"
                  style={{ color: show.name_ink }}
                >
                  {show.theme}
                </p>
                <div id="concept-note" className={noteOpen ? "space-y-3 text-left" : "line-clamp-3"}>
                  {noteOpen ? show.concept.map((para, i) => <p key={i}>{para}</p>) : <p>{show.concept.join(" ")}</p>}
                </div>
                <button
                  type="button"
                  aria-expanded={noteOpen}
                  aria-controls="concept-note"
                  onClick={() => setNoteOpen((o) => !o)}
                  className={`${textBtn} mt-1`}
                  style={{ color: show.name_ink }}
                >
                  {noteOpen ? "Read less" : "Read more"}
                </button>
              </div>
            )}
            <h1 className="text-[clamp(40px,8vw,88px)]">
              Who&apos;s <span className="highlight">visiting?</span>
            </h1>
            <p className="max-w-[44ch] text-[16px] sm:text-[18px]">
              Tell us who you are and what you want to see, and we&apos;ll map a route
              {show ? ` through ${show.name}` : ""}.
            </p>
            <div className="grid w-full max-w-[520px] grid-cols-2 gap-2" role="group" aria-label="I’m visiting as a">
              {GROUPS.map((g) => (
                <button
                  key={g.id}
                  className={`${onBlueBtn} min-h-12 border-yellow sm:min-h-14 bg-yellow whitespace-nowrap text-fixed-ink transition-transform duration-150 ease-out active:scale-[.97]`}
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
            {skipLinks}
          </>
        )}
      </div>
      {/* The other shows sit pinned along the bottom, clear of the notch and the home indicator. */}
      {step === "who" && switcher && (
        // A solid band in the show colour, so the buttons scroll under it rather than showing through.
        <div
          className="fixed inset-x-0 bottom-0 z-10 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] shadow-[0_-12px_16px_-4px_var(--band)]"
          style={tint ? ({ background: tint.bg, "--band": tint.bg } as CSSProperties) : undefined}
        >
          {switcher}
        </div>
      )}
      {ink}
    </div>
  );
}
