"use client";
import { mascotSrc, mascotSvg } from "@/lib/mascot";
import { useCatalog } from "@/lib/visitor/catalog-context";
import type { Project } from "@/lib/domain/types";

export function Mascot({ project, size = 120, className }: { project: Project; size?: number; className?: string }) {
  const c = useCatalog();
  const src = mascotSrc(project);
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} width={size} height={size} alt="" className={className} />;
  }
  return (
    <span
      className={className}
      style={{ display: "inline-block", width: size, height: size }}
      // Generated SVG containing only numbers and validated colours.
      dangerouslySetInnerHTML={{ __html: mascotSvg(project, c.clusters, size) }}
    />
  );
}
