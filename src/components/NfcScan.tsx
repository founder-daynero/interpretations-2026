"use client";
/**
 * Android Chrome only: read a badge tag from inside the app with Web NFC. iPhones and other
 * browsers open the tag's link directly from the system, so this button only shows where it works.
 */
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui";

interface NdefRecord {
  recordType: string;
  data?: DataView;
}
interface NdefReader {
  scan(opts?: { signal?: AbortSignal }): Promise<void>;
  onreading: ((e: { message: { records: NdefRecord[] } }) => void) | null;
  onreadingerror: (() => void) | null;
}

const noSubscribe = () => () => {};
const supported = () => "NDEFReader" in window;

export function NfcScan() {
  const router = useRouter();
  const ok = useSyncExternalStore(noSubscribe, supported, () => false);
  const [state, setState] = useState<"idle" | "scanning" | "error">("idle");
  if (!ok) return null;

  const scan = async () => {
    const Reader = (window as unknown as { NDEFReader: new () => NdefReader }).NDEFReader;
    const reader = new Reader();
    const ctrl = new AbortController();
    try {
      setState("scanning");
      await reader.scan({ signal: ctrl.signal });
      reader.onreading = (e) => {
        for (const r of e.message.records) {
          if (r.recordType !== "url" || !r.data) continue;
          const url = new TextDecoder().decode(r.data);
          const m = /\/t\/([A-Za-z0-9-]+)/.exec(url);
          if (m) {
            ctrl.abort();
            router.push(`/t/${m[1]}`);
            return;
          }
        }
      };
      reader.onreadingerror = () => setState("error");
    } catch {
      setState("error");
    }
  };

  return (
    <div>
      <Button variant="ghost" onClick={scan} disabled={state === "scanning"}>
        {state === "scanning" ? "Hold your phone to the tag…" : "Scan badge tag"}
      </Button>
      {state === "error" && (
        <p className="mt-1 text-sm text-muted">Couldn&apos;t read the tag. Try the printed QR code.</p>
      )}
    </div>
  );
}
