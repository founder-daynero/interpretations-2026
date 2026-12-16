"use client";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { Mascot } from "@/components/Mascot";
import { track } from "@/lib/analytics";
import { ButtonLink } from "@/components/ui";
import { BTS_PROJECT_N, SPECIAL_BADGES, earnedSpecials } from "@/lib/domain/badges";
import { SpecialBadgeArt } from "@/components/SpecialBadgeArt";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { resolveBadge, type BadgeResult } from "@/lib/visitor/badge";
import { useActions, useHydrated, usePlan, useVisitor } from "@/lib/visitor/hooks";
import { visitorStore } from "@/lib/visitor/state";
import { ACCENTS, BRAND, SHEEN } from "@/lib/theme";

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
          const had = earnedSpecials(
            { ...before, attendedEvents: 0 },
            c.projects.map((x) => x.id),
          );
          markCollected(p.id);
          const after = visitorStore.get();
          const now = earnedSpecials(
            { ...after, attendedEvents: 0 },
            c.projects.map((x) => x.id),
          );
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
  // The branding crew's QR earns Behind the scenes instead of an exhibit badge.
  const bts = ok && result.projectN === BTS_PROJECT_N;
  const fresh = result.status === "collected" && !bts;

  return (
    <div className="mx-auto max-w-[520px] text-center" data-testid="badge-result" data-status={result.status}>
      {bts && <SpecialBadgeArt id="bts" got className="mx-auto mb-3 size-44" />}
      {p && !bts && (
        // A new badge springs in, overshoots and wobbles to rest while confetti bursts out behind it.
        <div className="relative mx-auto mb-3 size-44" data-testid="badge-art">
          {fresh && <Burst />}
          <div
            className={`relative size-full rounded-full p-[6px] ${fresh ? "badge-pop" : ok ? "badge-settle" : ""}`}
            style={{
              background: ok ? SHEEN : "var(--line)",
            }}
          >
            <div className="grid size-full place-items-center rounded-full bg-bg">
              <span className={`inline-block ${fresh ? "badge-pop-mascot" : ""}`}>
                <Mascot project={p} size={140} />
              </span>
            </div>
          </div>
        </div>
      )}
      <h1 className={`text-[clamp(42px,7vw,68px)] ${fresh ? "badge-pop-title" : ""}`}>
        {bts
          ? result.status === "already"
            ? "You're already behind the scenes"
            : "Behind the scenes"
          : MESSAGES[result.status]}
      </h1>
      {p && !bts && <p className="mt-2 text-lg">{p.title}</p>}
      {bts && <p className="mt-2 text-lg">You found the branding crew. Special badge unlocked.</p>}
      <p className="mt-2 text-muted">
        {result.status === "collected" && !bts && `+100 points. That's ${s.collected.length} of ${c.projects.length}.`}
        {result.status === "too_soon_after_gate" &&
          `Badges unlock once you've spent a little time inside. Try again in ${Math.ceil(result.waitSeconds / 60)} min.`}
        {result.status === "too_fast" && `Try again in ${result.waitSeconds} seconds.`}
        {result.status === "invalid" &&
          "Ask the class team at this project for help, or scan the printed QR code instead."}
        {result.status === "offline" && "Check your connection and tap the tag again."}
      </p>
      {newSpecials
        .filter((id) => !(bts && id === "bts"))
        .map((id) => (
          <p key={id} className="mt-4 rounded-card bg-blue p-4 font-semibold text-on-blue">
            Special badge unlocked: {SPECIAL_BADGES.find((b) => b.id === id)?.name}
          </p>
        ))}
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {next && next.kind === "project" ? (
          <ButtonLink href="/">Next: {next.project.title}</ButtonLink>
        ) : (
          <ButtonLink href="/">My plan</ButtonLink>
        )}
        {p && ok && !bts && (
          <ButtonLink variant="ghost" href={`/projects/${p.n}?share=1`}>
            Share the poster
          </ButtonLink>
        )}
        <ButtonLink variant="ghost" href="/scrapbook">
          My badges
        </ButtonLink>
      </div>
    </div>
  );
}

/** Brand-coloured confetti that flies out from behind a new badge, once. */
function Burst() {
  const colours = [BRAND.yellow, ACCENTS.pink, ACCENTS.teal, ACCENTS.cyan, ACCENTS.purple, BRAND.black];
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      {Array.from({ length: 16 }, (_, i) => (
        <i
          key={i}
          className="badge-confetti"
          style={
            {
              "--a": `${(i * 360) / 16 + (i % 2 ? 8 : -8)}deg`,
              "--r": `${120 + (i % 3) * 22}px`,
              "--d": `${(i % 4) * 25}ms`,
              background: colours[i % colours.length],
              borderRadius: i % 3 === 0 ? "50%" : "2px",
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}
