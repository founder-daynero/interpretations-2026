"use client";
import { useState } from "react";
import { Button, type Variant } from "@/components/ui";
import { AUTH_PROVIDERS, rememberReturn } from "@/lib/env";
import { supabaseBrowser } from "@/lib/supabase/browser";

const LABEL = { google: "Continue with Google", apple: "Continue with Apple" } as const;

/**
 * "Continue with Google / Apple" buttons for the providers listed in NEXT_PUBLIC_AUTH_PROVIDERS.
 * With `link`, an anonymous visitor's session is upgraded in place so their badges carry over; if that
 * account already belongs to someone, it signs in to it instead.
 */
export function OAuthButtons({
  next,
  link = false,
  variant,
  onStart,
}: {
  next: string;
  link?: boolean;
  /** Button style for Google (Apple stays black, as Apple's guidelines ask). */
  variant?: Variant;
  /** Runs before leaving for the provider's page. */
  onStart?: (provider: (typeof AUTH_PROVIDERS)[number]) => void;
}) {
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const db = supabaseBrowser();
  if (!db || AUTH_PROVIDERS.length === 0) return null;

  const go = async (provider: (typeof AUTH_PROVIDERS)[number]) => {
    setBusy(true);
    setMsg(null);
    onStart?.(provider);
    rememberReturn(next);
    const redirectTo = `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    const linked = link ? await db.auth.linkIdentity({ provider, options: { redirectTo } }) : null;
    if (!linked || linked.error) {
      const { error } = await db.auth.signInWithOAuth({ provider, options: { redirectTo } });
      if (error) setMsg(error.message);
    }
    setBusy(false);
  };

  return (
    <div className="grid gap-2">
      {AUTH_PROVIDERS.map((p) => (
        <Button
          key={p}
          type="button"
          variant={p === "apple" ? (variant === "onBlue" ? "light" : "dark") : variant}
          onClick={() => go(p)}
          disabled={busy}
        >
          {LABEL[p]}
        </Button>
      ))}
      {msg && (
        <p className="text-sm" role="status">
          {msg}
        </p>
      )}
    </div>
  );
}
