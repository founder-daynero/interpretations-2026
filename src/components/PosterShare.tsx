"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { track } from "@/lib/analytics";
import { mascotSvg } from "@/lib/mascot";
import type { Project } from "@/lib/domain/types";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useActions } from "@/lib/visitor/hooks";
import { recordShare } from "@/lib/visitor/sync";
import { BRAND } from "@/lib/theme";

const W = 1080;
const H = 1350;

/** Draws the placeholder poster. Replaced by the branding class's template (projects.poster_url) when set. */
async function drawPoster(canvas: HTMLCanvasElement, p: Project, color: string, svg: string, where: string) {
  const g = canvas.getContext("2d");
  if (!g) return;
  try {
    await document.fonts.ready;
  } catch {
    /* ignore */
  }
  const display = getComputedStyle(document.documentElement).getPropertyValue("--font-syne") || "sans-serif";
  const text = getComputedStyle(document.documentElement).getPropertyValue("--font-inter") || "sans-serif";
  g.fillStyle = BRAND.blue;
  g.fillRect(0, 0, W, H);
  g.fillStyle = color;
  g.beginPath();
  g.arc(540, 700, 380, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = BRAND.paper;
  g.font = `800 112px ${display}`;
  g.fillText("Interpretations", 60, 170);
  g.font = `600 40px ${text}`;
  g.fillText("SMI Interim show 2026", 64, 236);
  await new Promise<void>((resolve) => {
    const img = new Image();
    img.onload = () => {
      g.drawImage(img, 250, 370, 580, 580);
      resolve();
    };
    img.onerror = () => resolve();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  });
  g.fillStyle = BRAND.paper;
  g.fillRect(0, 1060, W, 290);
  g.fillStyle = BRAND.ink;
  g.font = `800 72px ${display}`;
  g.fillText(p.title.length > 22 ? p.title.slice(0, 21) + "…" : p.title, 60, 1150);
  g.font = `500 38px ${text}`;
  g.fillText(`Project ${p.n}`, 60, 1210);
  g.fillStyle = BRAND.blue;
  g.fillText(`Find it in ${where}`, 60, 1270);
}

export function PosterShare({ project: p, onClose }: { project: Project; onClose: () => void }) {
  const c = useCatalog();
  const { markShared } = useActions();
  const ref = useRef<HTMLCanvasElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const where = c.buildingName(p.buildingId) + (p.roomConfirmed ? `, ${p.room}` : "");
  const caption = `Just saw "${p.title}" at Interpretations, the SMI Interim show. Come find it in ${where}. #SMIInterpretations`;

  useEffect(() => {
    if (p.posterUrl || !ref.current) return;
    const color = c.clusters.find((k) => k.id === p.clusters[0])?.color ?? BRAND.tint;
    void drawPoster(ref.current, p, color, mascotSvg(p, c.clusters, 580), where);
  }, [p, c, where]);

  const blob = async (): Promise<Blob | null> => {
    if (p.posterUrl) return (await fetch(p.posterUrl)).blob();
    return new Promise((r) => ref.current?.toBlob(r, "image/png") ?? r(null));
  };

  const done = (channel: string) => {
    markShared();
    void recordShare(p.n, channel);
    track({ name: "poster_shared", project: p.n, channel });
  };

  const share = async () => {
    const b = await blob();
    const file = b ? new File([b], `interpretations-${p.n}.png`, { type: b.type }) : null;
    if (file && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text: caption });
        done("share-sheet");
        setMsg("Shared. Hype crew badge unlocked.");
      } catch {
        /* cancelled */
      }
      return;
    }
    if (b) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = `interpretations-${p.n}.png`;
      a.click();
      URL.revokeObjectURL(a.href);
      setMsg("Poster saved. Post it on Instagram, then tap “I've posted it”.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center bg-[rgba(10,10,30,.55)] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Your poster"
    >
      <div className="relative max-h-[calc(100%-32px)] w-full max-w-[560px] overflow-auto rounded-[22px] bg-bg p-5">
        <button
          className="absolute top-2.5 right-2.5 size-11 rounded-full bg-panel text-2xl"
          onClick={onClose}
          aria-label="Close"
          autoFocus
        >
          ×
        </button>
        <h2 className="text-2xl font-extrabold">Your poster</h2>
        <p className="text-sm text-muted">Sized for an Instagram post (1080 × 1350).</p>
        {p.posterUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={p.posterUrl}
            alt={`Poster for ${p.title}`}
            className="mx-auto my-3 w-full max-w-[360px] rounded-control"
          />
        ) : (
          <canvas
            ref={ref}
            width={W}
            height={H}
            aria-label={`Poster for ${p.title}`}
            className="mx-auto my-3 block w-full max-w-[360px] rounded-control"
          />
        )}
        <div className="flex flex-wrap gap-2">
          <Button onClick={share}>Share</Button>
          <Button
            variant="ghost"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(caption);
                setMsg("Caption copied");
              } catch {
                setMsg(caption);
              }
            }}
          >
            Copy caption
          </Button>
          <Button
            variant="coral"
            onClick={() => {
              done("manual");
              setMsg("Thanks! Hype crew badge unlocked.");
            }}
          >
            I&apos;ve posted it
          </Button>
        </div>
        {msg && (
          <p className="mt-3 text-sm" role="status">
            {msg}
          </p>
        )}
      </div>
    </div>
  );
}
