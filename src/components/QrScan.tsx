"use client";
/**
 * Scan a badge tag's (or gate sign's) QR code from inside the site, so a phone whose camera app
 * doesn't read QR codes, or a visitor using the site as a home-screen app, can still collect badges.
 * Uses the browser's own BarcodeDetector where it has one (Chrome on Android) and the small jsQR
 * library everywhere else (Safari on iPhone), loaded only when the scanner opens. Only this site's
 * /t/ and /g/ links are followed; see tagPath.
 */
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { tagPath } from "@/lib/visitor/scan";

type Detect = (video: HTMLVideoElement, canvas: HTMLCanvasElement) => Promise<string | null>;

interface BarcodeDetectorLike {
  detect(src: CanvasImageSource): Promise<{ rawValue: string }[]>;
}
interface BarcodeDetectorCtor {
  new (opts: { formats: string[] }): BarcodeDetectorLike;
  getSupportedFormats?: () => Promise<string[]>;
}

async function makeDetector(): Promise<Detect> {
  const Native = (globalThis as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
  if (Native) {
    try {
      const formats = (await Native.getSupportedFormats?.()) ?? ["qr_code"];
      if (formats.includes("qr_code")) {
        const d = new Native({ formats: ["qr_code"] });
        return async (video) => (await d.detect(video))[0]?.rawValue ?? null;
      }
    } catch {
      // Fall through to jsQR.
    }
  }
  const jsQR = (await import("jsqr")).default;
  return async (video, canvas) => {
    // Scan a copy at most 640px wide: plenty for a tag held near the phone, and quick on old phones.
    const scale = Math.min(1, 640 / video.videoWidth);
    const w = Math.round(video.videoWidth * scale);
    const h = Math.round(video.videoHeight * scale);
    if (!w || !h) return null;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, w, h);
    const img = ctx.getImageData(0, 0, w, h);
    return jsQR(img.data, w, h, { inversionAttempts: "dontInvert" })?.data ?? null;
  };
}

type Status = "starting" | "scanning" | "wrong" | "denied" | "nocamera";

const STATUS_TEXT: Record<Status, string> = {
  starting: "Starting the camera…",
  scanning: "Point the camera at the QR code on the mascot.",
  wrong: "That QR code isn't one of the exhibition's badge tags. Try the one on the mascot.",
  denied:
    "The camera is blocked. Allow camera access for this site in your browser settings, or use your phone's camera app.",
  nocamera: "This device has no camera we can use here. Try your phone's camera app instead.",
};

/** The full-screen camera view. Closes on Escape, the × button, or once a tag is read. */
export function QrScanner({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<Status>("starting");
  // The parent passes a fresh onClose each render; keep the camera running across those.
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer = 0;
    let stopped = false;
    const stop = () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
    void (async () => {
      if (!navigator.mediaDevices?.getUserMedia) return setStatus("nocamera");
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch (e) {
        const name = (e as { name?: string }).name;
        return setStatus(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "nocamera");
      }
      if (stopped || !video.current) return stream.getTracks().forEach((t) => t.stop());
      video.current.srcObject = stream;
      await video.current.play().catch(() => {});
      setStatus("scanning");
      const detect = await makeDetector();
      const tick = async () => {
        if (stopped || !video.current || !canvas.current) return;
        let text: string | null = null;
        if (video.current.readyState >= 2) {
          try {
            text = await detect(video.current, canvas.current);
          } catch {
            text = null;
          }
        }
        if (stopped) return;
        if (text) {
          const path = tagPath(text, location.host);
          if (path) {
            stop();
            navigator.vibrate?.(40);
            close.current();
            router.push(path);
            return;
          }
          setStatus("wrong");
        }
        timer = window.setTimeout(tick, 180);
      };
      void tick();
    })();
    return stop;
  }, [router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onClose]);

  const live = status === "starting" || status === "scanning" || status === "wrong";
  // Into <body>, so no transformed parent (such as the stop carousel) can trap the full-screen view.
  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex flex-col bg-black text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Scan a badge QR code"
      data-testid="qr-scanner"
    >
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <video ref={video} playsInline muted autoPlay className="absolute inset-0 size-full object-cover" />
        <canvas ref={canvas} hidden />
        {live && (
          // A yellow frame to aim with; the rest of the picture is dimmed around it.
          <div
            aria-hidden
            className="qr-aim absolute top-1/2 left-1/2 size-[min(68vw,300px)] -translate-x-1/2 -translate-y-1/2 rounded-[22px] border-4 border-yellow shadow-[0_0_0_100vmax_rgba(0,0,0,.45)]"
          />
        )}
        <button
          className="absolute top-[max(12px,env(safe-area-inset-top))] right-3 grid size-11 place-items-center rounded-full bg-yellow text-2xl text-fixed-ink"
          onClick={onClose}
          aria-label="Close the scanner"
          autoFocus
        >
          ×
        </button>
      </div>
      <p
        className="flex-none px-5 pt-4 pb-[max(20px,env(safe-area-inset-bottom))] text-center text-[15px] leading-5"
        role="status"
        data-status={status}
      >
        {STATUS_TEXT[status]}
      </p>
    </div>,
    document.body,
  );
}

/** A button that opens the scanner. */
export function QrScanButton({
  className = "",
  label = "Scan badge QR",
  compact = false,
}: {
  className?: string;
  label?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        data-testid="qr-scan-button"
        onClick={() => setOpen(true)}
        aria-label={compact ? label : undefined}
        className={className}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5 flex-none"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 9h3v3H8zM13 13h3v3h-3zM13 9h3M8 15h2" />
        </svg>
        {!compact && <span>{label}</span>}
      </button>
      {open && <QrScanner onClose={() => setOpen(false)} />}
    </>
  );
}
