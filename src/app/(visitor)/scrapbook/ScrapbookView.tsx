"use client";
import Link from "next/link";
import { Mascot } from "@/components/Mascot";
import { SPECIAL_BADGES } from "@/lib/domain/badges";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useProgress, useVisitor } from "@/lib/visitor/hooks";

export function ScrapbookView() {
  const c = useCatalog();
  const s = useVisitor();
  const { specials } = useProgress();
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-[clamp(32px,4.4vw,48px)] font-extrabold">Scrapbook</h1>
        <p className="text-sm text-muted">
          {s.collected.length} of {c.projects.length} badges · <Link href="/account">Save them to an account</Link>
        </p>
      </div>
      <div className="mt-4 mb-7 grid gap-3.5 md:grid-cols-3">
        {SPECIAL_BADGES.map((b) => {
          const got = specials.includes(b.id);
          return (
            <div
              key={b.id}
              className={`flex items-center gap-3.5 rounded-[20px] p-[18px] ${got ? "bg-blue text-on-blue" : "bg-panel"}`}
            >
              <svg viewBox="0 0 64 64" className="size-16 flex-none" aria-hidden>
                <circle
                  cx="32"
                  cy="32"
                  r="29"
                  fill={got ? "#ff5b3a" : "none"}
                  stroke="currentColor"
                  strokeWidth={3}
                  strokeDasharray={got ? undefined : "5 5"}
                />
              </svg>
              <div>
                <h3 className="text-lg font-semibold">{b.name}</h3>
                <p className="text-sm">{b.description}</p>
                <p className="text-sm font-semibold">{got ? "Unlocked" : "Locked"}</p>
              </div>
            </div>
          );
        })}
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3.5">
        {c.projects.map((p) => {
          const got = s.collected.includes(p.id);
          return (
            <li key={p.id}>
              <Link
                href={`/projects/${p.n}`}
                className="block rounded-[18px] bg-panel p-3 text-center text-ink no-underline"
              >
                <div
                  className="mx-auto mb-2 size-28 rounded-full p-[5px]"
                  style={{
                    background: got
                      ? "conic-gradient(from 30deg,#ff5b3a,#ffd23f,#3ee6c1,#2f2bff,#d14bff,#ff5b3a)"
                      : "var(--line)",
                  }}
                >
                  <div
                    className={`grid size-full place-items-center overflow-hidden rounded-full bg-bg ${got ? "" : "opacity-35 grayscale"}`}
                  >
                    <Mascot project={p} size={92} />
                  </div>
                </div>
                <b className="block text-sm leading-tight">{p.title}</b>
                <span className="text-[13px] text-muted">
                  {got ? "Collected" : s.picks.includes(p.id) ? "In your journey" : c.buildingName(p.buildingId)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
