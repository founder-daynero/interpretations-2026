"use client";
import { EXHIBITION_BY_ID, openRoute, type ExhibitionId } from "@/lib/domain/exhibitions";
import { ButtonLink } from "./ui";

/**
 * For a show with no curated route (Intersections): where it is and how to see it, in the show's colours,
 * in place of a list of stops. `links` adds the ways on to the map and the live events.
 */
export function OpenRoute({ exhibition, links = true }: { exhibition: ExhibitionId | null; links?: boolean }) {
  const note = openRoute(exhibition);
  const show = exhibition ? EXHIBITION_BY_ID.get(exhibition) : undefined;
  if (!note || !show) return null;
  return (
    <div
      data-testid="open-route"
      className="rounded-card border border-fixed-ink p-4 md:p-5"
      style={{ background: show.bg, color: show.ink }}
    >
      <p className="eyebrow" style={{ color: show.name_ink }}>
        {show.name} · your route
      </p>
      <h2 className="mt-1 mb-2 text-[clamp(30px,6vw,44px)] leading-[0.95]" style={{ color: show.name_ink }}>
        {note.title}
      </h2>
      <p className="max-w-[48ch] text-[16px]">{note.body}</p>
      {links && (
        <div className="mt-3 flex flex-wrap gap-2">
          <ButtonLink variant="light" href="/map" className="min-h-11">
            Show me on the map
          </ButtonLink>
          <ButtonLink variant="light" href="/live" className="min-h-11">
            See live events
          </ButtonLink>
        </div>
      )}
    </div>
  );
}
