"use client";
/**
 * Building blocks for the welcome flow in the v1.11 guide's look: a light page (dark when the phone
 * is), condensed headlines with one tilted yellow word, thin-bordered option cards that turn yellow
 * when picked, and a footer bar that keeps the next step in reach.
 */
import { createContext, useContext, type ReactNode } from "react";
import { Logo } from "@/components/Brand";

/**
 * The show the visitor picked, when there is one: every step after "Which exhibition?" then sits on
 * that show's colour and poster texture, as its card in the picker does, with the step itself on a
 * light sheet so forms and lists stay readable.
 */
export type ShowTint = { bg: string; texture: string; texture_blend: "normal" | "screen" };
export const ShowTintContext = createContext<ShowTint | undefined>(undefined);

/** The show's poster texture filling its parent, drifting slowly, with the same blend as on its card. */
export function ShowTexture({ tint, fixed = false }: { tint: ShowTint; fixed?: boolean }) {
  return (
    <span
      aria-hidden
      className={`pointer-events-none bg-cover bg-center ${fixed ? "lines-drift fixed -inset-[6%]" : "absolute inset-0"}`}
      style={{ backgroundImage: `url(${tint.texture})`, mixBlendMode: tint.texture_blend }}
    />
  );
}

// Phone first: 44 px tall with 15 px type (the smallest comfortable tap target), a little larger from tablet up.
export const primaryBtn =
  "inline-flex min-h-11 items-center justify-center gap-2.5 rounded-card bg-blue px-5 text-[15px] font-semibold text-on-blue disabled:cursor-default disabled:opacity-40 sm:min-h-[50px] sm:px-6 sm:text-base";
export const secondaryBtn =
  "inline-flex min-h-11 items-center justify-center rounded-card border border-line bg-panel px-4 text-[15px] font-semibold sm:min-h-12 sm:px-[18px] sm:text-base";
export const textBtn = "min-h-11 self-start text-sm underline underline-offset-4";

/** The page frame: logo, the step label and progress dashes, then the step itself. */
export function Frame({
  label,
  step,
  steps = 3,
  onBack,
  children,
}: {
  label: string;
  step?: number;
  steps?: number;
  onBack?: () => void;
  children: ReactNode;
}) {
  const tint = useContext(ShowTintContext);
  if (tint)
    // On a show's colour and texture: the header sits on the texture, the step on a light sheet.
    return (
      <div className="relative isolate min-h-full overflow-hidden text-ink" style={{ background: tint.bg }}>
        <ShowTexture tint={tint} fixed />
        <header className="relative">
          <div className="mx-auto flex h-16 max-w-[680px] items-center gap-3 px-[max(4.5vw,16px)] md:h-[88px] md:gap-5">
            {onBack && (
              <BackButton
                onClick={onBack}
                className="!border-white/60 bg-black/15 !text-white hover:!border-yellow hover:!bg-yellow hover:!text-fixed-ink"
              />
            )}
            <Logo tone="dark" className="w-[104px] md:w-[150px]" />
          </div>
        </header>
        <div className="relative mx-2.5 mb-8 max-w-[720px] rounded-[22px] bg-bg pb-2 shadow-[0_8px_28px_rgba(0,0,0,0.22)] sm:mx-auto md:rounded-[28px]">
          <div className="mx-auto flex max-w-[680px] flex-col px-[max(4.5vw,16px)] pt-5 md:pt-8">
            <StepLabel label={label} step={step} steps={steps} />
            {children}
          </div>
        </div>
      </div>
    );
  return (
    <div className="min-h-full bg-bg text-ink">
      <header className="border-b border-line">
        {/* Same width as the content below, so the back button and logo line up with the page's left edge. */}
        <div className="mx-auto flex h-16 max-w-[680px] items-center gap-3 px-[max(4.5vw,16px)] md:h-[88px] md:gap-5">
          {onBack && <BackButton onClick={onBack} />}
          <Logo className="w-[104px] md:w-[150px]" />
          <p className="ml-auto hidden text-right text-[11px] leading-relaxed tracking-[0.12em] uppercase sm:block">
            Srishti Manipal Institute
            <br />
            <span className="text-muted">Your exhibition companion</span>
          </p>
        </div>
      </header>
      <div className="mx-auto flex max-w-[680px] flex-col px-[max(4.5vw,16px)] pt-5 md:pt-9">
        <StepLabel label={label} step={step} steps={steps} />
        {children}
      </div>
    </div>
  );
}

function StepLabel({ label, step, steps }: { label: string; step?: number; steps: number }) {
  return (
    <div className="mb-5 flex items-center justify-between md:mb-6">
      <p className="text-[12px] font-bold tracking-[0.13em] uppercase">{label}</p>
      {step !== undefined && (
        <span className="flex gap-[5px]" aria-label={`Step ${step + 1} of ${steps}`}>
          {Array.from({ length: steps }, (_, i) => (
            <i key={i} className={`h-[3px] w-[25px] ${i === step ? "bg-ink" : "bg-line"}`} />
          ))}
        </span>
      )}
    </div>
  );
}

/** The round back button from the v1.11 guide: a chevron in a thin circle. */
export function BackButton({ onClick, className = "" }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Back"
      className={`grid size-11 flex-none place-items-center rounded-full border border-line text-ink hover:bg-yellow hover:text-fixed-ink ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-6"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M15 5l-7 7 7 7" />
      </svg>
    </button>
  );
}

/** A big condensed headline: the first part plain, the last word on a tilted yellow block. */
export function Title({ lead, word }: { lead: string; word: string }) {
  return (
    <h1 className="text-[clamp(40px,9vw,80px)] leading-[0.98]">
      {lead}
      <br />
      {/* Pulled left by its own padding, so its letters line up with the line above. */}
      <span className="-ml-[0.08em] inline-block -rotate-1 bg-yellow px-[0.08em] leading-[1.06] text-fixed-ink">
        {word}
      </span>
    </h1>
  );
}

export function Intro({ children }: { children: ReactNode }) {
  return <p className="mt-[18px] mb-7 max-w-[420px] text-muted">{children}</p>;
}

/** The question above a set of cards, with a short hint under it. */
export function Label({ title, hint, id }: { title: string; hint?: string; id?: string }) {
  return (
    <div className="mb-3.5">
      <h2 id={id} className="mb-2 font-condensed text-[23px] leading-none font-bold normal-case sm:text-[27px]">
        {title}
      </h2>
      {hint && <span className="text-sm text-muted">{hint}</span>}
    </div>
  );
}

/** A tick in a circle, filled when the card is picked. */
export function Check({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className={`grid size-[22px] flex-none place-items-center rounded-full border text-[12px] ${
        on ? "border-fixed-ink bg-fixed-ink text-yellow" : "border-line text-transparent"
      }`}
    >
      ✓
    </span>
  );
}

/** An option card: thin border, yellow when picked. */
export const cardClass = (on: boolean) =>
  `relative flex w-full rounded-card border text-left transition-colors ${
    on ? "border-fixed-ink bg-yellow text-fixed-ink" : "border-line bg-bg hover:border-ink"
  }`;

/** A choice with a bold line and a smaller one under it. */
export function Choice({
  pressed,
  onClick,
  title,
  line,
  role,
}: {
  pressed: boolean;
  onClick: () => void;
  title: string;
  line?: string;
  role?: "radio";
}) {
  return (
    <button
      type="button"
      role={role}
      aria-pressed={role ? undefined : pressed}
      aria-checked={role ? pressed : undefined}
      onClick={onClick}
      className={`${cardClass(pressed)} mb-2 min-h-14 flex-col items-start gap-0.5 px-3.5 py-2.5 sm:mb-[9px] sm:min-h-16 sm:px-4 sm:py-3.5`}
    >
      <b className="font-semibold">{title}</b>
      {line && <small className={`text-[13px] ${pressed ? "text-fixed-ink/75" : "text-muted"}`}>{line}</small>}
    </button>
  );
}

/** The bar along the bottom: a status line and the next step. */
export function Footer({ status, children }: { status: ReactNode; children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 mt-6 flex items-center justify-between gap-3 border-t border-line bg-bg py-3 pb-[calc(12px+env(safe-area-inset-bottom,0px))] sm:mt-8 sm:gap-3.5 sm:py-[18px] sm:pb-[calc(18px+env(safe-area-inset-bottom,0px))]">
      <span className="text-sm text-muted" aria-live="polite">
        {status}
      </span>
      <div className="flex items-center gap-3">{children}</div>
    </div>
  );
}

/** Line icons for the interest clusters (from the v1.11 guide), drawn on a 32 × 32 grid. */
export const CLUSTER_ICONS: Record<string, ReactNode> = {
  eco: <path d="M7 24c0-12 11-17 19-18 0 13-6 21-16 19M7 28l14-15m-8 9-1-6m7 0 5 0" />,
  mem: (
    <>
      <path d="M16 27S3 19 3 11a7 7 0 0 1 13-3 7 7 0 0 1 13 3c0 8-13 16-13 16Z" />
      <path d="M11 14h10m-5-5v10" />
    </>
  ),
  perf: <path d="M5 5v15c0 6 11 10 11 10s11-4 11-10V5M5 8c6 3 16 3 22 0M10 15h2m8 0h2m-11 6c3 3 7 3 10 0" />,
  comm: <path d="M3 28V12l9-5v21m0-20 10-5v25M22 13l7-3v18M7 15v3m10-6v3m0 5v3M3 28h26" />,
  sound: <path d="M4 13v7m5-13v19m6-23v27m6-22v17m6-12v7" />,
  hist: <path d="M4 6c5-2 9-1 12 2 3-3 7-4 12-2v21c-5-2-9-1-12 1-3-2-7-3-12-1ZM16 8v20M8 12h4m-4 5h4m8-5h4m-4 5h4" />,
  make: <path d="m4 22 18-18 6 6-18 18-8 2Zm14-14 6 6M7 20l6 6M5 5l7 7m-4-10 4 4M21 22l7 7m-4-10 6 6" />,
  image: (
    <>
      <path d="M4 4h24v24H4zM4 23l8-8 6 6 4-4 6 6" />
      <circle cx="21" cy="11" r="3" />
    </>
  ),
};

/** Who's visiting icons, on a 24 × 24 grid. */
export const GROUP_ICONS: Record<string, ReactNode> = {
  guest: (
    <>
      <circle cx="8" cy="7" r="3" />
      <circle cx="17" cy="9" r="2.3" />
      <path d="M3 20v-3a5 5 0 0 1 10 0v3M13.5 20v-2.5a3.5 3.5 0 0 1 7 0V20" />
    </>
  ),
  learner: (
    <>
      <path d="m2 9 10-5 10 5-10 5z" />
      <path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6" />
    </>
  ),
};

export { inkOn } from "@/lib/theme";
