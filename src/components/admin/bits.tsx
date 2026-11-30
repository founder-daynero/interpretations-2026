import type { ComponentProps, ReactNode } from "react";

export const field = "min-h-11 rounded-control border-2 border-ink bg-bg px-3 py-2";

export function Flash({ msg }: { msg?: string | string[] }) {
  const m = Array.isArray(msg) ? msg[0] : msg;
  if (!m) return null;
  return (
    <p className="mb-4 rounded-control border-l-4 border-coral bg-panel px-4 py-2" role="status">
      {m}
    </p>
  );
}

export function Field({
  label,
  children,
  className = "",
}: {
  label: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`grid gap-1 text-[15px] font-medium ${className}`}>
      {label}
      {children}
    </label>
  );
}

export function Input(props: ComponentProps<"input">) {
  return <input {...props} className={`${field} ${props.className ?? ""}`} />;
}

export function Check({ label, ...props }: ComponentProps<"input"> & { label: ReactNode }) {
  return (
    <label className="flex min-h-11 items-center gap-2 text-[15px]">
      <input type="checkbox" className="size-5 accent-[var(--blue)]" {...props} />
      {label}
    </label>
  );
}

export function Section({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-6 rounded-card bg-panel p-5">
      <h2 className="text-2xl font-extrabold">{title}</h2>
      {intro && <p className="mt-1.5 mb-3 text-sm text-muted">{intro}</p>}
      {children}
    </section>
  );
}

export function Save({ children = "Save" }: { children?: ReactNode }) {
  return (
    <button className="inline-flex min-h-11 items-center justify-center rounded-control border-2 font-condensed uppercase tracking-[0.05em] border-blue bg-blue px-[18px] font-semibold text-on-blue">
      {children}
    </button>
  );
}
