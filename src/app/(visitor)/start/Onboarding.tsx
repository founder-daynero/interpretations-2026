"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { SwipeDeck } from "@/components/SwipeDeck";
import { formatHHMM } from "@/lib/domain/time";
import type { Preferences } from "@/lib/domain/types";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useActions, usePlan, useVisitor } from "@/lib/visitor/hooks";
import { visitorStore } from "@/lib/visitor/state";
import { setPostcard } from "@/lib/visitor/sync";
import { SignInStep } from "./SignInStep";
import { Logo, SmiLogo } from "@/components/Brand";
import type { CSSProperties } from "react";

const onBlueBtn =
  "inline-flex min-h-11 items-center justify-center rounded-control border-2 font-condensed text-[17px] uppercase tracking-[0.05em] px-[18px] font-semibold";

/**
 * The welcome screens are always the brand's black panel, whatever the phone's colour scheme. The
 * shared "blue" and "on-blue" tokens are re-pointed here so buttons and the swipe deck inside pick
 * up yellow-on-black.
 */
const panelColours = { "--blue": "#000000", "--on-blue": "#fbed21", "--muted": "#b3b3b3" } as CSSProperties;

export function Onboarding() {
  const c = useCatalog();
  const s = useVisitor();
  const router = useRouter();
  const params = useSearchParams();
  const { setGate, buildJourney } = useActions();
  const [step, setStep] = useState<"welcome" | "signin" | "swipe" | "result">(
    params.get("step") === "swipe" ? "swipe" : "welcome",
  );
  const [busy, setBusy] = useState(false);
  const gates = c.gates.filter((g) => g.active);
  const gate = s.gate ?? gates[0]?.id ?? "";

  // Back from Google or Apple: save the account's email for the postcard, then carry on swiping.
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
              Welcome to <span className="mt-1 inline-block bg-yellow px-2 pt-1 text-fixed-ink">Interpretations</span>
            </h1>
            <p className="max-w-[44ch] text-[19px]">
              {c.projects.length} projects are showing work across the campus. Seeing them all takes a whole day, so
              tell us what you&apos;re into and we&apos;ll plan seven stops for you.
            </p>
            <label className="flex flex-wrap items-center gap-2.5 font-semibold">
              You came in through
              <select
                className="min-h-11 rounded-control border-2 border-yellow bg-white px-3 font-semibold text-fixed-ink"
                value={gate}
                onChange={(e) => setGate(e.target.value, false)}
              >
                {gates.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                autoFocus
                className={`${onBlueBtn} border-yellow bg-yellow text-fixed-ink`}
                onClick={() => setStep(s.signinDone ? "swipe" : "signin")}
              >
                Pick your interests
              </button>
              {s.onboarded && (
                <button className={`${onBlueBtn} border-white text-white`} onClick={() => router.push("/")}>
                  Back to my journey
                </button>
              )}
            </div>
          </>
        )}
        {step === "signin" && <SignInStep onDone={() => setStep("swipe")} />}
        {step === "swipe" &&
          (busy ? <p className="font-display text-3xl">Planning your stops…</p> : <SwipeDeck onDone={finish} />)}
        {step === "result" && <Result onStart={() => router.push("/")} onAgain={() => setStep("swipe")} />}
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
        Your <span className="mt-1 inline-block bg-yellow px-2 pt-1 text-fixed-ink">seven stops</span>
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
          Swipe again
        </button>
      </div>
    </>
  );
}
