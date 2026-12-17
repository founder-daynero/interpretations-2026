"use client";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Mascot } from "@/components/Mascot";
import { NfcScan } from "@/components/NfcScan";
import { QrScanButton } from "@/components/QrScan";
import { Button } from "@/components/ui";
import type { Project } from "@/lib/domain/types";

/**
 * Shown when a visitor says "I'm at this stop": a reminder to collect the class's badge from its
 * mascot tag, by scanning the QR code with the phone camera or (on Android Chrome) tapping it. The
 * card springs in; Escape, the backdrop or "Got it" closes it.
 */
export function BadgeReminder({ project, onClose }: { project: Project; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onClose]);

  // Rendered into <body>: the stop card sits inside a sliding (transformed) row, which would otherwise
  // trap a fixed-position pop-up inside the card.
  return createPortal(
    <div
      className="badge-remind-backdrop fixed inset-0 z-[60] grid place-items-center bg-[rgba(10,10,30,.55)] p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="badge-remind-title"
        data-testid="badge-reminder"
        className="badge-remind-card w-full max-w-[400px] rounded-card border-2 border-fixed-ink bg-coral p-5 text-center text-fixed-ink"
      >
        {/* The mascot bobs gently inside a dashed ring: the badge still to be filled in. */}
        <div className="mx-auto mb-3 grid size-36 place-items-center rounded-full border-[3px] border-dashed border-fixed-ink bg-white/70">
          <span className="badge-remind-bob inline-block">
            <Mascot project={project} size={104} />
          </span>
        </div>
        <p className="eyebrow !text-[11px] !tracking-[0.1em]">You made it</p>
        <h2 id="badge-remind-title" className="mt-1 font-display text-[30px] leading-[30px] text-balance">
          Collect the {project.title} badge
        </h2>
        <p className="mt-3 text-[15px] leading-5">
          Look for this mascot in the room. Scan its QR code here or with your phone camera, or tap your phone on it, to
          add the badge to your collection.
        </p>
        <div className="mt-4 grid gap-2">
          <QrScanButton
            label="Scan the QR code"
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-control bg-fixed-ink px-4 text-[15px] sm:min-h-12 sm:text-[16px] font-semibold text-yellow"
          />
          <NfcScan />
          <Button variant="ghost" onClick={onClose} autoFocus className="w-full">
            Got it
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
