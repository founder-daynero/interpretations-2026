"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { track } from "@/lib/analytics";
import { mascotSvg } from "@/lib/mascot";
import type { Project } from "@/lib/domain/types";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { useActions } from "@/lib/visitor/hooks";
import { recordShare } from "@/lib/visitor/sync";
import { canShareFile, copyText, downloadBlob, fetchBlob, shareNative } from "@/lib/share";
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
  // Shrink the headline until it fits: the display font is wide and was cut off at the right edge.
  let size = 112;
  do {
    g.font = `800 ${size}px ${display}`;
    size -= 4;
  } while (size > 40 && g.measureText("Interpretations").width > W - 120);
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
  /** The finished poster, made as soon as it is drawn so Share works on the first tap. */
  const [file, setFile] = useState<File | null>(null);
  const [ready, setReady] = useState(false);
  const where = c.buildingName(p.buildingId) + (p.roomConfirmed ? `, ${p.room}` : "");
  const caption = `Just saw "${p.title}" at Interpretations, the SMI Interim show. Come find it in ${where}. #SMIInterpretations`;
  const filename = `interpretations-${p.n}.png`;

  useEffect(() => {
    let live = true;
    const keep = (b: Blob | null) => {
      if (!live) return;
      setFile(b ? new File([b], filename, { type: b.type || "image/png" }) : null);
      setReady(true);
    };
    if (p.posterUrl) {
      void fetchBlob(p.posterUrl).then(keep);
    } else if (ref.current) {
      const canvas = ref.current;
      const color = c.clusters.find((k) => k.id === p.clusters[0])?.color ?? BRAND.tint;
      void drawPoster(canvas, p, color, mascotSvg(p, c.clusters, 580), where).then(() =>
        canvas.toBlob((b) => keep(b), "image/png"),
      );
    }
    return () => {
      live = false;
    };
  }, [p, c, where, filename]);

  const link = () => `${location.origin}/projects/${p.n}`;

  const done = (channel: string) => {
    markShared();
    void recordShare(p.n, channel);
    track({ name: "poster_shared", project: p.n, channel });
  };

  const download = () => {
    if (file) {
      downloadBlob(file, filename);
      setMsg("Poster saved. Post it on Instagram, then tap “I've posted it”.");
    } else if (p.posterUrl) {
      // The artwork lives on another site that won't hand it over: open it so it can be saved from there.
      window.open(p.posterUrl, "_blank", "noopener");
    } else {
      setMsg("The poster is still being made. Try again in a moment.");
    }
  };

  const share = async () => {
    const r = await shareNative({ file, text: caption, url: link(), title: p.title });
    if (r === "shared") {
      done(canShareFile(file) ? "share-sheet" : "share-link");
      setMsg("Shared. Hype crew badge unlocked.");
    } else if (r === "unsupported") {
      // Desktop browsers mostly can't share: save the poster and copy the caption instead.
      download();
      if (await copyText(`${caption} ${link()}`)) setMsg("Poster saved and caption copied, ready to post.");
    }
  };

  const copyLink = async () => {
    setMsg((await copyText(link())) ? "Link copied" : link());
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
          <Button onClick={share} disabled={!ready}>
            Share
          </Button>
          <Button variant="ghost" onClick={download} disabled={!ready}>
            Download
          </Button>
          <Button variant="ghost" onClick={copyLink}>
            Copy link
          </Button>
          <Button variant="ghost" onClick={async () => setMsg((await copyText(caption)) ? "Caption copied" : caption)}>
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
