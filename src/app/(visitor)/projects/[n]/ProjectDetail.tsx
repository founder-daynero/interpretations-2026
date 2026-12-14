"use client";
import { floorName } from "@/lib/domain/campus";
import { inkOn } from "@/components/OnboardingParts";
import { NfcScan } from "@/components/NfcScan";
import { ClusterIcon } from "@/components/ClusterIcon";
import { Mascot } from "@/components/Mascot";
import { ButtonLink, Chip } from "@/components/ui";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useBadgesOn, useVisitor } from "@/lib/visitor/hooks";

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
          {p.roomConfirmed ? `, room ${p.room}` : " (room to be confirmed)"}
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
        {badges && !got && <NfcScan />}
        <ButtonLink variant="ghost" href="/projects">
          All projects
        </ButtonLink>
      </div>
    </article>
  );
}
