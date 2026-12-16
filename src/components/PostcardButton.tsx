"use client";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button, type Variant } from "@/components/ui";
import { HAS_SUPABASE } from "@/lib/env";
import { myPostcard } from "@/lib/visitor/sync";
import { visitorStore } from "@/lib/visitor/state";
import { postcardSeen } from "@/lib/visitor/postcard";

/** The made-up sample journey, shown when the site runs without a database. */
const SAMPLE = "0".repeat(24);

/**
 * Opens the visitor's journey postcard on the site: the envelope, the flip, the mascots and the
 * WhatsApp and story sharing. It shows only what the visitor saw (marked done, or a badge from a mascot
 * QR code or an NFC tag), so it sends that list first. Nothing is emailed; the visitor shares it.
 */
export function PostcardButton({
  children = "See my postcard",
  variant = "solid",
  className = "",
}: {
  children?: ReactNode;
  variant?: Variant;
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const open = async () => {
    setBusy(true);
    setFailed(false);
    const s = visitorStore.get();
    const interests = Object.entries(s.prefs)
      .filter(([, v]) => v === "love" || v === "like")
      .map(([id]) => id);
    const token = HAS_SUPABASE ? await myPostcard(postcardSeen(s), s.exhibition, interests) : SAMPLE;
    if (token) router.push(`/postcard/${token}`);
    else {
      setFailed(true);
      setBusy(false);
    }
  };
  return (
    <>
      <Button variant={variant} className={className} disabled={busy} onClick={() => void open()}>
        {busy ? "Opening your postcard…" : children}
      </Button>
      {failed && (
        <p className="text-sm" role="status">
          Your postcard didn&apos;t open. Check your connection and try again.
        </p>
      )}
    </>
  );
}
