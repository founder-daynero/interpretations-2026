"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { InterestPicker } from "@/components/InterestPicker";
import { formatHHMM } from "@/lib/domain/time";
import type { Preferences } from "@/lib/domain/types";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useActions, usePlan, useVisitor } from "@/lib/visitor/hooks";
import { visitorStore } from "@/lib/visitor/state";
import { setPostcard } from "@/lib/visitor/sync";
import { SignInStep } from "./SignInStep";
import { Logo, SmiLogo } from "@/components/Brand";
import { Mascot } from "@/components/Mascot";
import type { CSSProperties } from "react";

const onBlueBtn =
  "inline-flex min-h-11 items-center justify-center rounded-control border-2 font-condensed text-[17px] uppercase tracking-[0.05em] px-[18px] font-semibold";

/**
 * The welcome screens are always the brand's black panel, whatever the phone's colour scheme. The
 * shared "blue" and "on-blue" tokens are re-pointed here so buttons and the interest tiles inside pick
 * up yellow-on-black.
 */
const panelColours = { "--blue": "#000000", "--on-blue": "#fbed21", "--muted": "#b3b3b3" } as CSSProperties;

export function Onboarding() {
  const c = useCatalog();
  const s = useVisitor();
  const router = useRouter();
  const params = useSearchParams();
  const { setGate, buildJourney } = useActions();
  const [step, setStep] = useState<"welcome" | "intro" | "entrance" | "signin" | "interests" | "result">(
    // "swipe" is the old name, still used by sign-in links that are already out there.
    params.get("step") === "interests" || params.get("step") === "swipe" ? "interests" : "welcome",
  );
  const [busy, setBusy] = useState(false);
  // Each step starts at the top of the panel, not where the last one was scrolled to.
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panel.current?.scrollTo(0, 0);
  }, [step]);
  const gates = c.gates.filter((g) => g.active);
  const gate = s.gate ?? gates[0]?.id ?? "";

  // Back from Google or Apple: save the account's email for the postcard, then carry on to the interests.
  const signedIn = params.get("signedin") === "1";
  useEffect(() => {
    if (!signedIn) return;
    void setPostcard().then((email) =>
      visitorStore.set((st) => ({ ...st, signinDone: true, postcardEmail: email ?? st.postcardEmail })),
    );
  }, [signedIn]);

  const finish = async (prefs: Preferences) => {
    setBusy(true);
    if (!s.gate && gate) setGate(gate, false);
    await buildJourney(prefs);
    setBusy(false);
    setStep("result");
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
        {step === "welcome" && (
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
              {/* The onboarding flows live in the standalone guide page (public/guide), so this is a full page load. */}
              <a autoFocus href="/guide" className={`${onBlueBtn} border-yellow bg-yellow text-fixed-ink`}>
                Get started
              </a>
              {s.onboarded && (
                <button className={`${onBlueBtn} border-white text-white`} onClick={() => router.push("/")}>
                  Back to my journey
                </button>
              )}
            </div>
          </>
        )}
        {step === "intro" && <Intro onStart={() => setStep("entrance")} />}
        {step === "entrance" && (
          <Entrance
            gates={gates}
            gate={s.gate}
            onPick={(id) => setGate(id, false)}
            onNext={() => setStep(s.signinDone ? "interests" : "signin")}
          />
        )}
        {step === "signin" && <SignInStep onDone={() => setStep("interests")} />}
        {step === "interests" &&
          (busy ? (
            <p className="font-display text-3xl">Planning your stops…</p>
          ) : (
            <InterestPicker initial={s.prefs} onDone={finish} />
          ))}
        {step === "result" && <Result onStart={() => router.push("/")} onAgain={() => setStep("interests")} />}
      </div>
    </div>
  );
}

function Result({ onStart, onAgain }: { onStart: () => void; onAgain: () => void }) {
  const c = useCatalog();
  const s = useVisitor();
  const { plan, now } = usePlan();
  const gate = c.gates.find((g) => g.id === s.gate);
  const hours = Math.round(((plan.end - now) / 60) * 10) / 10;
  const stops = plan.stops.filter((x) => x.kind === "project");
  return (
    <>
      <h1 className="text-[clamp(44px,9vw,96px)]">
        Your <span className="highlight">seven stops</span>
      </h1>
      <p className="max-w-[52ch] text-lg">
        Starting from the {gate?.name ?? "entrance"}, about {hours} hours at an easy pace, finishing around{" "}
        {formatHHMM(plan.end)}. Collect each project&apos;s badge at the back of its room.
      </p>
      <ol className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3">
        {stops.map((st, i) =>
          st.kind === "project" ? (
            <li key={st.project.id} className="rounded-card border-2 border-white/25 bg-black/60 p-3.5">
              <span className="inline-block bg-yellow px-1.5 font-display text-2xl text-fixed-ink">{i + 1}</span>
              <b className="mt-1.5 block font-condensed text-[21px] leading-tight font-semibold uppercase">
                {st.project.title}
              </b>
              <span className="text-sm">
                Project {st.project.n}, {c.buildingName(st.project.buildingId)}
              </span>
            </li>
          ) : null,
        )}
      </ol>
      <div className="flex flex-wrap gap-2">
        <button autoFocus className={`${onBlueBtn} border-yellow bg-yellow text-fixed-ink`} onClick={onStart}>
          Start the journey
        </button>
        <button className={`${onBlueBtn} border-white text-white`} onClick={onAgain}>
          Change interests
        </button>
      </div>
    </>
  );
}

/** Top line of every welcome screen: the institute logo and the show dates. */
function PanelTop() {
  return (
    <div className="flex items-start justify-between gap-4">
      <SmiLogo className="w-[min(200px,52vw)]" />
      <p className="eyebrow text-right leading-relaxed text-yellow">
        18–19
        <br />
        Dec 2026
      </p>
    </div>
  );
}

function Steps({ items }: { items: [string, string][] }) {
  return (
    <ol className="border-t border-white/25">
      {items.map(([title, line], i) => (
        <li key={title} className="flex items-center gap-4 border-b border-white/25 py-3.5">
          <span className="grid size-9 flex-none place-items-center bg-yellow font-display text-xl text-fixed-ink">
            {i + 1}
          </span>
          <span>
            <b className="block font-condensed text-[18px] leading-tight font-semibold uppercase">{title}</b>
            <span className="text-sm text-white/70">{line}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

const arrow = (
  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
    <path d="M4 12h16M14 6l6 6-6 6" />
  </svg>
);
const bigBtn =
  "flex min-h-14 w-full items-center justify-between border-2 border-yellow bg-yellow px-5 font-condensed text-[19px] font-semibold tracking-[0.05em] text-fixed-ink uppercase disabled:opacity-40";

/** After the welcome: what the day is about, in three steps. */
function Intro({ onStart }: { onStart: () => void }) {
  const c = useCatalog();
  const n = c.projects.length;
  const shown = [c.projects[6], c.projects[n - 1], c.projects[18]].filter((p) => p !== undefined);
  return (
    <>
      <PanelTop />
      <div className="relative mx-auto mt-2 h-[170px] w-[280px]" aria-hidden>
        {shown.map((p, i) => (
          <div
            key={p.id}
            className={`absolute top-3 grid size-[132px] place-items-center border-2 border-fixed-ink bg-white ${
              i === 0
                ? "left-0 -rotate-[10deg]"
                : i === 1
                  ? "left-[74px] z-10 -translate-y-3 bg-yellow shadow-[6px_6px_0_#000]"
                  : "right-0 rotate-[9deg]"
            }`}
          >
            <Mascot project={p} size={92} />
            <span className="absolute top-1.5 left-1.5 bg-fixed-ink px-1.5 font-display text-lg leading-tight text-yellow">
              {String(p.n).padStart(2, "0")}
            </span>
          </div>
        ))}
      </div>
      <Logo tone="dark" className="w-[min(300px,70vw)]" priority />
      <p className="eyebrow text-yellow">Your campus field guide</p>
      <h1 className="text-[clamp(44px,11vw,88px)] leading-[0.92]">
        Collect {n} mascots.
        <br />
        <span className="highlight">Fill your scrapbook.</span>
      </h1>
      <Steps
        items={[
          ["Follow your own trail", "Seven stops picked from what you're into."],
          ["Find the mascot", "Tap your phone on the badge at the back of each room."],
          ["Collect and unlock", "Fill your scrapbook and earn special badges."],
        ]}
      />
      <button className={bigBtn} onClick={onStart}>
        Start my journey {arrow}
      </button>
    </>
  );
}

/**
 * Checks the gate the visitor came in through, so the route starts there. Each gate's QR code or
 * NFC tag (/g/<gate>) sets it already, so this screen just asks "right?". If it's wrong, or the
 * visitor opened the site without scanning, they pick their gate from the list.
 */
function Entrance({
  gates,
  gate,
  onPick,
  onNext,
}: {
  gates: { id: string; name: string }[];
  gate: string | null;
  onPick: (id: string) => void;
  onNext: () => void;
}) {
  const detected = gates.find((g) => g.id === gate);
  // Remembered so the list stays open after a pick, instead of jumping back to "right?".
  const [choosing, setChoosing] = useState(!detected);

  return (
    <>
      <PanelTop />
      <div className="relative mx-auto mt-4 grid size-[150px] place-items-center" aria-hidden>
        <span className="absolute inset-0 rotate-45 border border-yellow/30" />
        <span className="absolute inset-[22px] rotate-45 border border-yellow/60" />
        <span className="grid size-14 place-items-center bg-yellow text-fixed-ink">
          <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth={2.5}>
            <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
          </svg>
        </span>
      </div>
      <p className="eyebrow text-yellow">Quick check</p>
      {detected && !choosing ? (
        <>
          <h1 className="text-[clamp(44px,11vw,88px)]">
            You came in at
            <br />
            <span className="highlight">{detected.name}</span>
          </h1>
          <p className="max-w-[44ch] text-[19px]">Right? Your route will start from here.</p>
          <button autoFocus className={bigBtn} onClick={onNext}>
            Yes, that&apos;s right {arrow}
          </button>
          <button
            className="min-h-12 border-2 border-white px-5 font-condensed text-[17px] font-semibold tracking-[0.05em] text-white uppercase"
            onClick={() => setChoosing(true)}
          >
            No, I came in another way
          </button>
        </>
      ) : (
        <>
          <h1 className="text-[clamp(44px,11vw,88px)]">
            Which gate did
            <br />
            <span className="highlight">you use</span>
          </h1>
          <p className="max-w-[44ch] text-white/80">
            Tap the one you came in through and your route will start from there.
          </p>
          <div role="radiogroup" aria-label="You came in through" className="border-t border-white/25">
            {gates.map((g, i) => {
              const on = g.id === gate;
              return (
                <button
                  key={g.id}
                  role="radio"
                  aria-checked={on}
                  onClick={() => onPick(g.id)}
                  className={`flex min-h-14 w-full items-center gap-4 border-b border-white/25 px-2 text-left ${on ? "bg-yellow text-fixed-ink" : ""}`}
                >
                  <span className={`font-display text-lg ${on ? "" : "text-yellow"}`}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <b className="flex-1 font-condensed text-[19px] font-semibold uppercase">{g.name}</b>
                  {on && (
                    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={3}>
                      <path d="m5 12 5 5 9-10" />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
          <button className={bigBtn} disabled={!gate} onClick={onNext}>
            Continue {arrow}
          </button>
          {!gate && (
            <button
              className="self-center text-sm text-white/80 underline"
              onClick={() => {
                if (gates[0]) onPick(gates[0].id);
                onNext();
              }}
            >
              Not sure? Start from the {gates[0]?.name ?? "main gate"}
            </button>
          )}
        </>
      )}
    </>
  );
}
