"use client";
/**
 * 360° walk-through and Gaussian splat viewer for a confusing area. Shows the real footage when
 * the zone has a URL (set in the admin), otherwise a clearly labelled placeholder.
 */
import { OrbitControls, Splat } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { hash, rng } from "@/lib/domain/random";
import type { MediaClip, MediaZone } from "@/lib/domain/types";

function placeholderPano(z: MediaZone): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 1024;
  const g = c.getContext("2d")!;
  const r = rng(hash(z.id));
  g.fillStyle = "#f4f1ea";
  g.fillRect(0, 0, 2048, 330);
  for (let i = 0; i < 16; i++) {
    g.fillStyle = i % 2 ? "#ece6da" : "#e2dbcd";
    g.fillRect(i * 128, 330, 128, 330);
    g.fillStyle = "#b9b0a0";
    g.fillRect(i * 128 + 30 + r() * 20, 420, 50, 240);
  }
  g.fillStyle = "#cfc6b4";
  g.fillRect(0, 660, 2048, 364);
  for (const cx of [512, 1536]) {
    g.fillStyle = "#fbed21";
    for (let i = 0; i < 5; i++) {
      const y = 680 + i * 55;
      const w = 30 + i * 16;
      g.beginPath();
      g.moveTo(cx - w, y + 30);
      g.lineTo(cx, y);
      g.lineTo(cx + w, y + 30);
      g.lineTo(cx + w * 0.6, y + 30);
      g.lineTo(cx, y + 14);
      g.lineTo(cx - w * 0.6, y + 30);
      g.closePath();
      g.fill();
    }
  }
  g.fillStyle = "#000000";
  g.font = "800 34px sans-serif";
  g.textAlign = "center";
  for (const x of [512, 1536]) g.fillText(`360° placeholder: ${z.name}`, x, 298);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function PanoSphere({ zone, url, kind }: { zone: MediaZone; url: string | null; kind: MediaClip["kind"] | null }) {
  const { texture, video } = useMemo(() => {
    let video: HTMLVideoElement | null = null;
    let t: THREE.Texture;
    if (url && kind === "video") {
      video = document.createElement("video");
      video.src = url;
      video.crossOrigin = "anonymous";
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      t = new THREE.VideoTexture(video);
    } else if (url) {
      t = new THREE.TextureLoader().load(url);
    } else {
      t = placeholderPano(zone);
    }
    t.colorSpace = THREE.SRGBColorSpace;
    return { texture: t, video };
  }, [zone, url, kind]);
  useEffect(() => {
    void video?.play().catch(() => undefined);
    return () => {
      video?.pause();
      texture.dispose();
    };
  }, [texture, video]);
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(50, 64, 32);
    g.scale(-1, 1, 1);
    return g;
  }, []);
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial map={texture} />
    </mesh>
  );
}

function PlaceholderCloud({ zone }: { zone: MediaZone }) {
  const geo = useMemo(() => {
    const r = rng(hash(zone.id) + 3);
    const pos: number[] = [];
    const col: number[] = [];
    const add = (x: number, y: number, z: number, s: number) => {
      pos.push(x, y, z);
      const v = s * (0.85 + r() * 0.3);
      col.push(v * 0.95, v * 0.9, v * 0.82);
    };
    const L = 24;
    for (let i = 0; i < L * 900; i++) add(r() * L - L / 2, 0, (r() - 0.5) * 4, 0.55);
    for (const side of [-2, 2]) for (let i = 0; i < L * 700; i++) add(r() * L - L / 2, r() * 3, side, 0.82);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    return g;
  }, [zone.id]);
  return (
    <points geometry={geo}>
      <pointsMaterial size={0.05} vertexColors />
    </points>
  );
}

function PanoCamera() {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    camera.position.set(0, 0, 0.1);
  }, [camera]);
  return null;
}

export function MediaViewer({ zone, onClose }: { zone: MediaZone; onClose: () => void }) {
  const [mode, setMode] = useState<"pano" | "splat">("pano");
  const [clipIndex, setClipIndex] = useState(0);
  const clip = zone.clips[clipIndex] ?? zone.clips[0];
  const panoUrl = clip ? clip.url : zone.panoUrl;
  const panoKind = clip ? clip.kind : zone.panoKind;
  const real = mode === "pano" ? panoUrl : zone.splatUrl;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center bg-[rgba(10,10,30,.55)] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={zone.name}
    >
      <div className="relative max-h-[calc(100%-32px)] w-full max-w-[860px] overflow-auto rounded-card bg-bg p-5">
        <button
          className="absolute top-2.5 right-2.5 size-11 rounded-full bg-panel text-2xl"
          onClick={onClose}
          aria-label="Close"
          autoFocus
        >
          ×
        </button>
        <h2 className="pr-12 text-3xl">{zone.name}</h2>
        <p className="mt-1 text-sm text-muted">{zone.why}</p>
        <div className="my-3 flex flex-wrap gap-2">
          {(["pano", "splat"] as const).map((m) => (
            <button
              key={m}
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={`min-h-11 rounded-control border-2 font-condensed uppercase tracking-[0.05em] border-blue px-4 font-semibold ${mode === m ? "bg-blue text-on-blue" : "text-blue"}`}
            >
              {m === "pano" ? "360° walk-through" : "3D scan"}
            </button>
          ))}
        </div>
        {mode === "pano" && zone.clips.length > 1 && (
          <div className="-mt-1 mb-3 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Floor">
            {zone.clips.map((c, i) => (
              <button
                key={c.url}
                aria-pressed={i === clipIndex}
                onClick={() => setClipIndex(i)}
                className={`min-h-11 shrink-0 rounded-full border-[1.5px] border-line px-3.5 text-sm font-semibold ${i === clipIndex ? "bg-ink text-bg" : ""}`}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}
        <div className="relative h-[min(52vh,440px)] overflow-hidden rounded-card bg-[#15151c]">
          {!real && (
            <span className="absolute top-2.5 left-2.5 z-10 rounded-control bg-coral px-2.5 py-1 text-[13px] font-semibold text-fixed-ink">
              Placeholder until the footage arrives
            </span>
          )}
          <Canvas
            camera={{ fov: mode === "pano" ? 75 : 55, position: mode === "pano" ? [0, 0, 0.1] : [-10, 8, 10] }}
            key={mode}
          >
            <Suspense fallback={null}>
              {mode === "pano" ? (
                <>
                  <PanoCamera />
                  <PanoSphere zone={zone} url={panoUrl} kind={panoKind} />
                  <OrbitControls
                    enableZoom={false}
                    enablePan={false}
                    rotateSpeed={-0.35}
                    autoRotate
                    autoRotateSpeed={0.4}
                  />
                </>
              ) : (
                <>
                  {zone.splatUrl ? <Splat src={zone.splatUrl} /> : <PlaceholderCloud zone={zone} />}
                  <OrbitControls enableDamping autoRotate autoRotateSpeed={0.6} />
                </>
              )}
            </Suspense>
          </Canvas>
        </div>
        <p className="mt-1.5 text-[13px] text-muted">
          {mode === "pano" ? "Drag to look around." : "Drag to turn, scroll or pinch to zoom."}
        </p>
      </div>
    </div>
  );
}
