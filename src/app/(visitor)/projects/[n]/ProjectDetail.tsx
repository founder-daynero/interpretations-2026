"use client";
import { floorName, roomPhrase } from "@/lib/domain/campus";
import { inkOn } from "@/components/OnboardingParts";
import { NfcScan } from "@/components/NfcScan";
import { QrScanButton } from "@/components/QrScan";
import { ClusterIcon } from "@/components/ClusterIcon";
import { Mascot } from "@/components/Mascot";
import { ButtonLink, Chip } from "@/components/ui";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useBadgesOn, useVisitor } from "@/lib/visitor/hooks";
import type { ProjectBrief } from "@/lib/domain/types";

export function ProjectDetail({ id }: { id: string }) {
  const c = useCatalog();
  const s = useVisitor();
  const badges = useBadgesOn();
  const p = c.byId.get(id);
  if (!p) return null;
  const got = s.collected.includes(p.id);
  const b = c.buildings.find((x) => x.id === p.buildingId);
  const home = c.clusters.find((x) => x.id === p.clusters[0]);
  return (
    <article className="mx-auto max-w-[640px]">
      <p className="flex items-center gap-3">
        <span
          className="grid size-16 place-items-center font-display text-[34px]"
          style={{ background: home?.color, color: inkOn(home?.color ?? "#fbed21") }}
        >
          {p.n}
        </span>
        <span className="text-sm font-semibold text-muted">Project {p.n}</span>
        {/* Students collecting for the scrapbook see the mascot to look for at the back of the room. */}
        {badges && (
          <span className="ml-auto flex items-center gap-2 text-sm text-muted" data-testid="project-mascot">
            {got ? "In your scrapbook" : "Find this mascot"}
            <Mascot project={p} size={64} className={got ? "" : "opacity-90"} />
          </span>
        )}
      </p>
      <h1 className="text-[clamp(42px,7vw,68px)]">{p.title}</h1>
      {p.fullTitle !== p.title && <p className="mt-1 text-muted">{p.fullTitle}</p>}
      {p.brief && wallTitle(p.brief.exhibitTitle, p.fullTitle) && (
        <p className="mt-1 text-muted">
          On the wall as <span className="font-semibold text-ink">{p.brief.exhibitTitle}</span>
        </p>
      )}
      <p className="mt-3 text-lg">{p.oneLiner}</p>
      <div className="mt-2">
        {p.clusters.map((k) => (
          <Chip key={k}>
            <span className="inline-flex items-center gap-1.5">
              <ClusterIcon id={k} className="size-5" />
              {c.clusters.find((x) => x.id === k)?.name ?? k}
            </span>
          </Chip>
        ))}
      </div>
      <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-muted">Where</dt>
        <dd>
          {c.buildingName(p.buildingId)}
          {p.roomConfirmed ? `, ${roomPhrase(p.room)}` : " (room to be confirmed)"}
          {`, ${floorName(p.floor)}`}
        </dd>
        <dt className="text-muted">Access</dt>
        <dd>{p.stepFree ? "Step-free" : b?.hasLift ? "Lift available" : "Stairs only"}</dd>
        {badges && (
          <>
            <dt className="text-muted">Badge</dt>
            <dd>{got ? "Collected" : "At the back of the exhibit. Tap your phone on the mascot or its card."}</dd>
          </>
        )}
      </dl>
      <div className="mt-5 flex flex-wrap gap-2">
        <ButtonLink href={`/map?to=${p.id}`}>Show on map</ButtonLink>
        {badges && !got && (
          <QrScanButton className="inline-flex min-h-11 items-center gap-2 rounded-control border border-line px-4 font-semibold text-ink" />
        )}
        {badges && !got && <NfcScan />}
        <ButtonLink variant="ghost" href="/projects">
          All projects
        </ButtonLink>
      </div>
      {p.brief && <Brief brief={p.brief} />}
    </article>
  );
}

const words = (t: string) =>
  new Set(
    t
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2)
      .map((w) => w.replace(/s$/, "")),
  );

/**
 * The title on the wall, when it would help someone match the sign to this page: only if it isn't
 * just the sign-up title again ("Colour that resist Homogeneity" next to "Colours That Resist Homogeneity").
 */
function wallTitle(wall: string, fullTitle: string) {
  const a = words(wall);
  const b = words(fullTitle);
  if (!a.size) return false;
  const shared = [...a].filter((w) => b.has(w)).length;
  return shared / Math.min(a.size, b.size || 1) < 0.6;
}

const paragraphs = (text: string) =>
  text.split(/\n+/).map((line, i) => (
    <p key={i} className="mt-3 first:mt-0">
      {line}
    </p>
  ));

/**
 * The class brief, as the artists and facilitators wrote it. It sits under the way there, so a visitor
 * standing in a corridor still gets the room and the map button first.
 */
function Brief({ brief }: { brief: ProjectBrief }) {
  // A few forms left the poster abstract blank; the reflection then stands in for it.
  const about = brief.abstract || brief.reflection;
  const label = "eyebrow mt-7 block text-muted first:mt-0";
  return (
    <section className="mt-8 border-t border-line pt-6" aria-label="Class brief">
      {about && (
        <>
          <h2 className={label}>About the project</h2>
          <div className="mt-2 text-[17px] leading-relaxed">{paragraphs(about)}</div>
        </>
      )}
      {brief.keywords.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Keywords">
          {brief.keywords.map((k) => (
            <li key={k} className="rounded-full border border-line px-3 py-1 text-sm">
              {k}
            </li>
          ))}
        </ul>
      )}
      {brief.medium && (
        <>
          <h2 className={label}>Made with</h2>
          <p className="mt-2 leading-relaxed">{brief.medium}</p>
        </>
      )}
      {brief.facilitators.length > 0 && (
        <>
          <h2 className={label}>Facilitated by</h2>
          <ul className="mt-2 grid gap-4">
            {brief.facilitators.map((f) => (
              <li key={f.name}>
                <p className="font-semibold">{f.name}</p>
                {f.practice && <p className="text-sm text-muted">{f.practice}</p>}
                {f.bio && <p className="mt-1 leading-relaxed">{f.bio}</p>}
              </li>
            ))}
          </ul>
        </>
      )}
      {brief.abstract && brief.reflection && (
        <details className="mt-7 rounded-card border border-line px-4 py-3">
          <summary className="cursor-pointer font-semibold">How it came together</summary>
          <div className="mt-3 leading-relaxed">{paragraphs(brief.reflection)}</div>
        </details>
      )}
    </section>
  );
}
