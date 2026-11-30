import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export type Variant = "solid" | "ghost" | "coral" | "dark" | "light" | "onBlue";
const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-control border-2 font-condensed uppercase tracking-[0.05em] px-[18px] font-semibold no-underline disabled:cursor-default disabled:opacity-45";
const variants: Record<Variant, string> = {
  solid: "border-blue bg-blue text-on-blue",
  ghost: "border-blue bg-transparent text-blue",
  coral: "border-fixed-ink bg-coral text-fixed-ink",
  dark: "border-fixed-ink bg-fixed-ink text-yellow",
  /** White, for a second button on a black panel. */
  light: "border-white bg-white text-fixed-ink",
  /** For buttons on the black brand panel, such as the welcome screens (yellow there). */
  onBlue: "border-on-blue bg-on-blue text-blue",
};

export function Button({
  variant = "solid",
  className = "",
  ...rest
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={`${base} ${variants[variant]} ${className}`} {...rest} />;
}

export function ButtonLink({
  variant = "solid",
  className = "",
  ...rest
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={`${base} ${variants[variant]} ${className}`} {...rest} />;
}

export function Chip({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "event" | "discovery" }) {
  const t =
    tone === "event"
      ? "border-fixed-ink bg-coral text-fixed-ink"
      : tone === "discovery"
        ? "border-dashed border-ink bg-bg"
        : "border-line bg-bg";
  return (
    <span
      className={`mr-1 mt-1 inline-block whitespace-nowrap rounded-control border px-2 py-0.5 font-condensed text-[14px] font-medium uppercase tracking-[0.04em] ${t}`}
    >
      {children}
    </span>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-card bg-panel p-5 ${className}`}>{children}</div>;
}
