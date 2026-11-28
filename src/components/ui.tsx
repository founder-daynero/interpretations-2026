import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "solid" | "ghost" | "coral" | "dark";
const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-[1.5px] px-[18px] font-semibold no-underline disabled:cursor-default disabled:opacity-45";
const variants: Record<Variant, string> = {
  solid: "border-blue bg-blue text-on-blue",
  ghost: "border-blue bg-transparent text-blue",
  coral: "border-coral bg-coral text-[#121218]",
  dark: "border-[#121218] bg-[#121218] text-white",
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
      ? "border-coral bg-coral text-[#121218]"
      : tone === "discovery"
        ? "border-dashed border-line bg-bg"
        : "border-line bg-bg";
  return (
    <span className={`mr-1 mt-1 inline-block whitespace-nowrap rounded-[10px] border px-2 py-0.5 text-[13px] ${t}`}>
      {children}
    </span>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[20px] bg-panel p-5 ${className}`}>{children}</div>;
}
