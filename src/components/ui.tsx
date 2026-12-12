import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export type Variant = "solid" | "ghost" | "coral" | "dark" | "light" | "onBlue";
const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-control border px-[18px] font-semibold no-underline disabled:cursor-default disabled:opacity-40";
const variants: Record<Variant, string> = {
  solid: "border-blue bg-blue text-on-blue",
  ghost: "border-line bg-panel text-ink",
  coral: "border-coral bg-coral text-fixed-ink",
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
        ? "border-dashed border-muted bg-bg"
        : "border-line bg-bg";
  return (
    <span
      className={`mr-1 mt-1 inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[13px] font-medium ${t}`}
    >
      {children}
    </span>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-card bg-panel p-5 ${className}`}>{children}</div>;
}

/**
 * A cluster's colour dot. The faint grey ring keeps the black and white clusters visible on both themes.
 */
export function Swatch({ color, className = "size-3" }: { color: string; className?: string }) {
  return (
    <i
      aria-hidden
      className={`inline-block flex-none rounded-full shadow-[inset_0_0_0_1px_rgba(128,128,128,.6)] ${className}`}
      style={{ background: color }}
    />
  );
}
