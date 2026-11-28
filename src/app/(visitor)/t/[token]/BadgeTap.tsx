"use client";
import { useEffect, useRef, useState } from "react";
import { Mascot } from "@/components/Mascot";
import { track } from "@/lib/analytics";
import { ButtonLink } from "@/components/ui";
import { SPECIAL_BADGES, earnedSpecials } from "@/lib/domain/badges";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { resolveBadge, type BadgeResult } from "@/lib/visitor/badge";
import { useActions, useHydrated, usePlan, useVisitor } from "@/lib/visitor/hooks";
import { visitorStore } from "@/lib/visitor/state";

const MESSAGES: Record<BadgeResult["status"], string> = {
  collected: "Badge collected",
  already: "You already have this badge",
  too_soon_after_gate: "Take a look around first",
  too_fast: "Slow down a little",
  invalid: "This tag isn't recognised",
  offline: "Couldn't reach the badge server",
};

export function BadgeTap({ token }: { token: string }) {
  const c = useCatalog();
  const s = useVisitor();
  const hydrated = useHydrated();
  const { markCollected } = useActions();
  const { plan } = usePlan();
  const [result, setResult] = useState<BadgeResult | null>(null);
  const [newSpecials, setNewSpecials] = useState<string[]>([]);
  const ran = useRef(false);

  useEffect(() => {
    if (!hydrated || ran.current) return;
    ran.current = true;
    void (async () => {
      const before = visitorStore.get();
      const r = await resolveBadge(token, before, c.settings.minSecondsBetweenBadges);
      if ((r.status === "collected" || r.status === "already") && r.projectN) {
        const p = c.byN.get(r.projectN);
        if (p) {
          const had = earnedSpecials({ ...before, attendedEvents: 0 }, c.projects.length);
          markCollected(p.id);
          const after = visitorStore.get();
          const now = earnedSpecials({ ...after, attendedEvents: 0 }, c.projects.length);
          setNewSpecials(now.filter((x) => !had.includes(x)));
        }
      }
      track({ name: "badge_tap", status: r.status, project: r.projectN });
      setResult(r);
    })();
  }, [hydrated, token, c, markCollected]);

  if (!result) return <p className="text-muted">Checking the tag…</p>;
  const p = result.projectN ? c.byN.get(result.projectN) : undefined;
  const ok = result.status === "collected" || result.status === "already";
  const next = plan.stops.find((x) => x.kind === "project");

  return (
    <div className="mx-auto max-w-[520px] text-center" data-testid="badge-result" data-status={result.status}>
      {p && (
        <div
          className="mx-auto mb-3 size-44 rounded-full p-[6px]"
          style={{
            background: ok
              ? "conic-gradient(from 30deg,#ff5b3a,#ffd23f,#3ee6c1,#2f2bff,#d14bff,#ff5b3a)"
              : "var(--line)",
          }}
        >
          <div className="grid size-full place-items-center rounded-full bg-bg">
            <Mascot project={p} size={140} />
          </div>
        </div>
      )}
      <h1 className="text-[clamp(32px,4.4vw,48px)] font-extrabold">{MESSAGES[result.status]}</h1>
      {p && <p className="mt-2 text-lg">{p.title}</p>}
      <p className="mt-2 text-muted">
        {result.status === "collected" && `+100 points. That's ${s.collected.length} of ${c.projects.length}.`}
        {result.status === "too_soon_after_gate" &&
          `Badges unlock once you've spent a little time inside. Try again in ${Math.ceil(result.waitSeconds / 60)} min.`}
        {result.status === "too_fast" && `Try again in ${result.waitSeconds} seconds.`}
        {result.status === "invalid" &&
          "Ask the class team at this project for help, or scan the printed QR code instead."}
        {result.status === "offline" && "Check your connection and tap the tag again."}
      </p>
      {newSpecials.map((id) => (
        <p key={id} className="mt-4 rounded-2xl bg-blue p-4 font-semibold text-on-blue">
          Special badge unlocked: {SPECIAL_BADGES.find((b) => b.id === id)?.name}
        </p>
      ))}
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {next && next.kind === "project" ? (
          <ButtonLink href="/">Next: {next.project.title}</ButtonLink>
        ) : (
          <ButtonLink href="/">My journey</ButtonLink>
        )}
        {p && ok && (
          <ButtonLink variant="ghost" href={`/projects/${p.n}?share=1`}>
            Share the poster
          </ButtonLink>
        )}
        <ButtonLink variant="ghost" href="/scrapbook">
          Scrapbook
        </ButtonLink>
      </div>
    </div>
  );
}
