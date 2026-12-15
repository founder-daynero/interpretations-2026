"use client";
import { useState, type FormEvent } from "react";
import { Frame, Title, textBtn } from "@/components/OnboardingParts";
import { OAuthButtons } from "@/components/OAuthButtons";
import { Button } from "@/components/ui";
import { SIGNIN_COPY } from "@/lib/copy";
import { rememberReturn } from "@/lib/env";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { ensureSession, setPostcard } from "@/lib/visitor/sync";
import { visitorStore } from "@/lib/visitor/state";

/**
 * Sign-in as a step of the welcome: Google, or an email link, keeps the plan (and the scrapbook) on
 * any phone and sends the postcard after the show. "Skip, no email" is as big as the rest: nothing is
 * lost by skipping, and the Account page offers it again later.
 */
export function SignInStep({
  badges,
  next,
  onBack,
  onDone,
}: {
  /** Whether the visitor is collecting badges, so the copy talks about the scrapbook or just the plan. */
  badges: boolean;
  /** Where Google sends the visitor back to. */
  next: string;
  onBack: () => void;
  onDone: () => void;
}) {
  const db = supabaseBrowser();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const finish = () => {
    visitorStore.set((st) => ({ ...st, signinDone: true }));
    onDone();
  };

  const emailLink = async (e: FormEvent) => {
    e.preventDefault();
    const value = email.trim().toLowerCase();
    setBusy(true);
    if (db) {
      await ensureSession();
      rememberReturn(next);
      const back = `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
      const { error } = await db.auth.updateUser({ email: value }, { emailRedirectTo: back });
      // The email already belongs to an account: send a sign-in link to that one instead.
      if (error)
        await db.auth.signInWithOtp({ email: value, options: { emailRedirectTo: back, shouldCreateUser: false } });
      await setPostcard(value);
    }
    visitorStore.set((st) => ({ ...st, postcardEmail: value }));
    setBusy(false);
    setSent(value);
  };

  return (
    <Frame label="Keep your plan" onBack={onBack}>
      <div data-testid="signin-step">
        <Title lead="Keep it" word="with you." />
        <p className="mt-4 max-w-[46ch] text-[17px]">
          {badges
            ? "Sign in to keep your scrapbook and plan on any phone. After the show, we’ll email you a postcard of your journey."
            : "Sign in to keep your plan on any phone. After the show, we’ll email you a postcard of your journey."}
        </p>
        {sent ? (
          <div className="mt-6 max-w-[460px] rounded-card border border-line bg-panel p-4" role="status">
            <p>
              Check <b>{sent}</b> for a link to confirm it. You can carry on now, it works from any page.
            </p>
            <Button className="mt-3 w-full" onClick={finish}>
              Carry on
            </Button>
          </div>
        ) : (
          <div className="mt-6 grid max-w-[460px] gap-3">
            <OAuthButtons next={next} link onStart={() => visitorStore.set((st) => ({ ...st, signinDone: true }))} />
            <form onSubmit={emailLink} className="grid gap-2">
              <label className="grid gap-1 font-medium">
                {SIGNIN_COPY.emailLabel}
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-12 rounded-control border border-line bg-bg px-3"
                />
              </label>
              <Button variant="ghost" disabled={busy}>
                {SIGNIN_COPY.emailButton}
              </Button>
            </form>
            <button className={`${textBtn} mt-1 self-center text-[16px]`} onClick={finish}>
              Skip, no email needed
            </button>
            <p className="text-sm text-muted">{SIGNIN_COPY.fineprint}</p>
          </div>
        )}
      </div>
    </Frame>
  );
}
