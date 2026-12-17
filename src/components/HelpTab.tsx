"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { HAS_SUPABASE } from "@/lib/env";
import { visitorStore } from "@/lib/visitor/state";
import { cancelHelp, myHelp, requestHelp, type HelpColour } from "@/lib/visitor/sync";
import { HELP_COLOURS } from "@/lib/help-colours";

type Ask =
  | { state: "sending" }
  | { state: "sent"; code: string; colour: HelpColour; seen: boolean }
  | { state: "offline" };

/**
 * The help tab, pinned to the left edge (the maps keep their controls on the right) of every visitor screen (welcome, map, plan, projects,
 * events, postcards). Tapping it opens one full screen: go to the reception, where a crew member will
 * come and help. The tap also alerts the crew's Help desk (/crew), and the visitor's phone shows a big
 * 3-digit code on a colour, so the crew can pick them out of a crowd at the reception. Staff screens
 * (/admin, /crew) leave it out. It sits under the first-load splash and over
 * everything else, the QR scanner and street view included.
 */
export function HelpTab() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const tab = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const [ask, setAsk] = useState<Ask>({ state: "sending" });

  // Each tap asks for help (a second tap within 30 minutes keeps the same code)…
  const openHelp = () => {
    setOpen(true);
    if (!HAS_SUPABASE) return setAsk({ state: "offline" });
    setAsk({ state: "sending" });
    void requestHelp(location.pathname, visitorStore.get().exhibition).then((r) =>
      setAsk(r ? { state: "sent", code: r.code, colour: r.colour, seen: false } : { state: "offline" }),
    );
  };
  // …then the screen checks every 10 seconds whether a crew member has picked it up.
  useEffect(() => {
    if (!open || !HAS_SUPABASE) return;
    const timer = setInterval(() => {
      void myHelp().then((m) => {
        if (m?.handled) setAsk((a) => (a.state === "sent" && a.code === m.code ? { ...a, seen: true } : a));
      });
    }, 10_000);
    return () => clearInterval(timer);
  }, [open]);

  // Focus moves to "Got it" when the screen opens, and back to the tab when it closes.
  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      close.current?.focus();
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") setOpen(false);
      };
      document.addEventListener("keydown", onKey);
      return () => document.removeEventListener("keydown", onKey);
    }
    if (wasOpen.current) tab.current?.focus();
  }, [open]);

  if (path?.startsWith("/admin") || path?.startsWith("/crew")) return null;

  return (
    <>
      {!open && (
        <button
          ref={tab}
          type="button"
          data-testid="help-tab"
          aria-haspopup="dialog"
          onClick={openHelp}
          className="help-tab fixed top-[44%] left-0 z-[85] flex -translate-y-1/2 flex-col items-center gap-1 rounded-r-[10px] border-2 border-l-0 border-fixed-ink bg-yellow py-2.5 pr-1 pl-1 font-condensed text-[13px] font-bold tracking-[0.08em] text-fixed-ink uppercase shadow-[0_6px_20px_#0004] md:gap-1.5 md:py-3 md:pr-1.5 md:pl-1.5 md:text-[15px]"
        >
          <span
            aria-hidden
            className="help-q grid size-5 place-items-center rounded-full bg-fixed-ink text-[13px] leading-none text-yellow md:size-6 md:text-[15px]"
          >
            ?
          </span>
          <span className="[writing-mode:vertical-rl] rotate-180">Help</span>
        </button>
      )}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="help-title"
          data-testid="help-screen"
          className="help-in fixed inset-0 z-[95] overflow-y-auto bg-fixed-ink text-white"
        >
          <div className="mx-auto flex min-h-full max-w-[560px] flex-col items-center justify-center gap-5 px-6 py-10 text-center">
            <CrewMate />
            <h1 id="help-title" className="text-[clamp(44px,12vw,80px)] leading-[0.95]">
              Go to the <span className="highlight text-fixed-ink">reception</span>
            </h1>
            <p className="max-w-[30ch] text-[20px] leading-snug">A crew member will be there to help you shortly.</p>
            <HelpCode ask={ask} />
            <p className="max-w-[34ch] text-[15px] text-[#b3b3b3]">
              The reception is at the entrance, where Rooh and Raah meet.
            </p>
            <button
              ref={close}
              type="button"
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex min-h-12 min-w-[180px] items-center justify-center rounded-control border-2 border-yellow bg-yellow px-6 font-condensed text-[18px] font-semibold tracking-[0.05em] text-fixed-ink uppercase transition-transform duration-150 ease-out active:scale-[.97]"
            >
              Got it
            </button>
            {ask.state === "sent" && !ask.seen && (
              <button
                type="button"
                onClick={() => {
                  void cancelHelp();
                  setOpen(false);
                }}
                className="min-h-11 text-[15px] font-semibold text-white underline underline-offset-[3px]"
              >
                I don&apos;t need help any more
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/** The help code, big, on its colour: the visitor holds this up so the crew can find them. */
function HelpCode({ ask }: { ask: Ask }) {
  if (ask.state === "offline")
    return (
      <p className="max-w-[34ch] text-[15px]" role="status">
        Head to the reception and ask anyone in a crew T-shirt.
      </p>
    );
  if (ask.state === "sending")
    return (
      <p className="text-[15px] text-[#b3b3b3]" role="status">
        Letting the crew know…
      </p>
    );
  const c = HELP_COLOURS[ask.colour];
  return (
    <div role="status" data-testid="help-code" className="flex w-full max-w-[340px] flex-col items-center gap-2">
      <p className="font-condensed text-[15px] font-semibold tracking-[0.08em] text-yellow uppercase">
        {ask.seen ? "A crew member has seen your request" : "The crew have been told · your help code"}
      </p>
      <div
        className="w-full rounded-card border-4 border-white px-4 pt-3 pb-2"
        style={{ background: c.bg, color: c.ink }}
        aria-label={`Help code ${ask.code.split("").join(" ")}, ${c.name}`}
      >
        <span className="block font-display text-[clamp(88px,30vw,128px)] leading-none tracking-[0.06em]">
          {ask.code}
        </span>
        <span className="mt-1.5 block font-condensed text-[17px] font-bold tracking-[0.1em] uppercase">{c.name}</span>
      </div>
      <p className="max-w-[32ch] text-[15px]">Hold this screen up at the reception so the crew can find you.</p>
    </div>
  );
}

/** A little crew member in the show's pink T-shirt, with a headset, waving and blinking, hearts rising. */
function CrewMate() {
  return (
    <svg viewBox="0 0 200 190" className="help-crew w-[min(170px,42vw)]" role="img" aria-label="A crew member waving">
      {/* Hearts drifting up. */}
      <path
        className="help-heart"
        style={{ animationDelay: "0s" }}
        d="M40 70c-6-8-18-2-12 8l12 12 12-12c6-10-6-16-12-8Z"
        fill="#E52E82"
      />
      <path
        className="help-heart"
        style={{ animationDelay: "1.1s" }}
        d="M162 58c-4-6-14-1-9 6l9 9 9-9c5-7-5-12-9-6Z"
        fill="#FBED21"
      />
      <path
        className="help-heart"
        style={{ animationDelay: "2s" }}
        d="M150 108c-3-4-10-1-7 4l7 7 7-7c3-5-4-8-7-4Z"
        fill="#E52E82"
      />
      <g className="help-bounce">
        {/* Body: the crew T-shirt. */}
        <rect x="62" y="108" width="76" height="64" rx="22" fill="#E52E82" stroke="#000" strokeWidth="3" />
        <text
          x="100"
          y="148"
          textAnchor="middle"
          fontSize="17"
          fontWeight="800"
          fill="#fff"
          fontFamily="var(--font-acumin), sans-serif"
          letterSpacing="1.5"
        >
          CREW
        </text>
        {/* Resting arm. */}
        <path d="M66 124c-12 8-16 20-12 30" stroke="#000" strokeWidth="3" fill="none" strokeLinecap="round" />
        <circle cx="55" cy="156" r="8" fill="#FBED21" stroke="#000" strokeWidth="3" />
        {/* Waving arm, turning at the shoulder. */}
        <g className="help-wave">
          <path d="M134 122c12-6 20-20 20-34" stroke="#000" strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="155" cy="82" r="9" fill="#FBED21" stroke="#000" strokeWidth="3" />
        </g>
        {/* Head. */}
        <circle cx="100" cy="70" r="40" fill="#FBED21" stroke="#000" strokeWidth="3" />
        {/* Headset band, ear cup and mic. */}
        <path d="M62 66a38 38 0 0 1 76 0" stroke="#000" strokeWidth="5" fill="none" strokeLinecap="round" />
        <rect x="55" y="60" width="12" height="20" rx="5" fill="#000" />
        <path d="M61 80c0 12 10 18 22 18" stroke="#000" strokeWidth="3" fill="none" strokeLinecap="round" />
        <circle cx="85" cy="98" r="4" fill="#000" />
        {/* Face: blinking eyes, cheeks and a smile. */}
        <g className="help-blink">
          <ellipse cx="88" cy="68" rx="4.5" ry="6" fill="#000" />
          <ellipse cx="114" cy="68" rx="4.5" ry="6" fill="#000" />
        </g>
        <circle cx="80" cy="82" r="6" fill="#E52E82" opacity=".55" />
        <circle cx="122" cy="82" r="6" fill="#E52E82" opacity=".55" />
        <path d="M91 84c5 7 15 7 20 0" stroke="#000" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}
