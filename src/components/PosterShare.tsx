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

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** The brand's vector-line pattern, tinted. */
async function linePattern(color: string, w: number, h: number): Promise<HTMLCanvasElement | null> {
  const img = await loadImage("/brand/pattern-lines.png");
  if (!img) return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) return null;
  g.drawImage(img, 0, 0, w, h);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
  return c;
}

const cssFont = (name: string, fallback: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

/**
 * Draws the placeholder poster in the Interpretations 2026 style: SMI logo on a white strip, the
 * logo, the line pattern on black, the project's mascot on its cluster colour, and the title on a
 * yellow block. Replaced by the branding class's template (projects.poster_url) when set.
 */
async function drawPoster(canvas: HTMLCanvasElement, p: Project, color: string, svg: string, where: string) {
  const g = canvas.getContext("2d");
  if (!g) return;
  try {
    await document.fonts.ready;
  } catch {
    /* ignore */
  }
  const display = cssFont("--font-heading", "Impact, sans-serif");
  const sub = cssFont("--font-sub", "sans-serif");
  const [smi, logo, lines, mascot] = await Promise.all([
    loadImage("/brand/smi-logo.png"),
    loadImage("/brand/logo-on-dark.png"),
    linePattern(BRAND.yellow, 1400, 1236),
    loadImage("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)),
  ]);

  g.fillStyle = BRAND.black;
  g.fillRect(0, 0, W, H);
  if (lines) {
    g.save();
    g.globalAlpha = 0.4;
    g.translate(W / 2, 690);
    g.rotate(-0.12);
    g.drawImage(lines, -700, -618);
    g.restore();
  }

  // White strip with the SMI logo, as on every show poster.
  g.fillStyle = BRAND.white;
  g.fillRect(0, 0, W, 124);
  if (smi) g.drawImage(smi, 48, 22, 428, 80);
  if (logo) g.drawImage(logo, W - 48 - 400, 150, 400, 183);

  // The mascot on a tilted block of its cluster colour.
  g.save();
  g.translate(430, 640);
  g.rotate(-0.04);
  g.fillStyle = color;
  g.fillRect(-270, -250, 540, 500);
  g.strokeStyle = BRAND.black;
  g.lineWidth = 6;
  g.strokeRect(-270, -250, 540, 500);
  g.restore();
  if (mascot) g.drawImage(mascot, 190, 400, 480, 480);

  // Title block.
  const title = p.title.toUpperCase();
  let size = 120;
  do {
    g.font = `400 ${size}px ${display}`;
    size -= 4;
  } while (size > 48 && g.measureText(title).width > W - 150);
  const tw = Math.min(g.measureText(title).width, W - 120);
  g.save();
  g.translate(60, 960);
  g.rotate(-0.025);
  g.fillStyle = BRAND.yellow;
  g.fillRect(0, 0, tw + 48, size + 52);
  g.fillStyle = BRAND.black;
  g.textBaseline = "top";
  g.fillText(title, 24, 28, W - 150);
  g.restore();

  g.textBaseline = "alphabetic";
  // Acumin Condensed for labels, as in the guidelines.
  g.font = `600 condensed 44px ${sub}`;
  const where2 = `PROJECT ${p.n}  ·  FIND IT IN ${where.toUpperCase()}`;
  const ww = Math.min(g.measureText(where2).width, W - 160);
  g.fillStyle = BRAND.white;
  g.fillRect(84, 1150, ww + 36, 66);
  g.fillStyle = BRAND.black;
  g.fillText(where2, 102, 1199, W - 160);

  g.fillStyle = BRAND.white;
  g.font = `600 condensed 30px ${sub}`;
  if ("letterSpacing" in g) (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = "6px";
  g.fillText("SMI PROJECTS EXHIBITION  ·  18–19 DECEMBER  ·  10 AM – 4 PM", 60, 1300, W - 120);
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
      <div className="relative max-h-[calc(100%-32px)] w-full max-w-[560px] overflow-auto rounded-card border-2 border-ink bg-bg p-5">
        <button
          className="absolute top-2.5 right-2.5 size-11 rounded-control border-2 border-ink bg-coral text-2xl text-fixed-ink"
          onClick={onClose}
          aria-label="Close"
          autoFocus
        >
          ×
        </button>
        <h2 className="text-4xl">Your poster</h2>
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
