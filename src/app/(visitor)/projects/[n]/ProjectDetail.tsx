"use client";
import { Mascot } from "@/components/Mascot";
import { ButtonLink, Chip } from "@/components/ui";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useVisitor } from "@/lib/visitor/hooks";

export function ProjectDetail({ id }: { id: string }) {
  const c = useCatalog();
  const s = useVisitor();
  const p = c.byId.get(id);
  if (!p) return null;
  const got = s.collected.includes(p.id);
  const b = c.buildings.find((x) => x.id === p.buildingId);
  return (
    <article className="mx-auto max-w-[640px]">
      <div className="grid place-items-center">
        <Mascot project={p} size={170} />
      </div>
      <p className="mt-2 text-sm font-semibold text-muted">Project {p.n}</p>
      <h1 className="text-[clamp(32px,4.4vw,48px)] font-extrabold">{p.title}</h1>
      {p.fullTitle !== p.title && <p className="mt-1 text-muted">{p.fullTitle}</p>}
      <p className="mt-3 text-lg">{p.oneLiner}</p>
      <div className="mt-2">
        {p.clusters.map((k) => (
          <Chip key={k}>{c.clusters.find((x) => x.id === k)?.name ?? k}</Chip>
        ))}
      </div>
      <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-muted">Where</dt>
        <dd>
          {c.buildingName(p.buildingId)}
          {p.roomConfirmed ? `, room ${p.room}` : " (room to be confirmed)"}
          {p.floor > 0 ? `, floor ${p.floor}` : ", ground floor"}
        </dd>
        <dt className="text-muted">Access</dt>
        <dd>{p.stepFree ? "Step-free" : b?.hasLift ? "Lift available" : "Stairs only"}</dd>
        <dt className="text-muted">Badge</dt>
        <dd>{got ? "Collected" : "At the back of the exhibit. Tap your phone on the mascot or its card."}</dd>
      </dl>
      <div className="mt-5 flex flex-wrap gap-2">
        <ButtonLink href={`/map?to=${p.id}`}>Show on map</ButtonLink>
        <ButtonLink variant="ghost" href="/projects">
          All projects
        </ButtonLink>
      </div>
    </article>
  );
}
