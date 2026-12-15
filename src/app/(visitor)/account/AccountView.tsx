"use client";
import type { User } from "@supabase/supabase-js";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button, Card } from "@/components/ui";
import { OAuthButtons } from "@/components/OAuthButtons";
import { rememberReturn } from "@/lib/env";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { useBadgesOn, useVisitor } from "@/lib/visitor/hooks";
import { ensureSession, setPostcard } from "@/lib/visitor/sync";
import { visitorStore } from "@/lib/visitor/state";
import { SIGNIN_COPY } from "@/lib/copy";

/**
 * Optional sign-in. Every visitor already has an anonymous account; linking Google or Apple, or confirming an
 * email turns it into a permanent one with the same id, so badges carry over. Signing in on a new
 * phone loads the badges saved to that account.
 */
export function AccountView() {
  const db = supabaseBrowser();
  const s = useVisitor();
  const badges = useBadgesOn();
  // With badges off this page is only about keeping your plan and getting the postcard.
  const heading = badges ? "Save your scrapbook" : "Sign in";
  const params = useSearchParams();
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(params.get("auth_error"));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!db) return;
    void ensureSession().then(() => db.auth.getUser().then(({ data }) => setUser(data.user)));
    const { data } = db.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, [db]);

  if (!db) {
    return (
      <Card className="max-w-[560px]">
        <h1 className="text-[40px]">{heading}</h1>
        <p className="mt-2">
          Sign-in turns on once the live database is connected.{" "}
          {badges ? "Your badges are saved on this phone for now." : "Your plan is saved on this phone for now."}
        </p>
      </Card>
    );
  }

  const back = () => {
    rememberReturn("/account");
    return `${location.origin}/auth/callback?next=/account`;
  };
  const anonymous = !user || user.is_anonymous;

  const emailLink = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await db.auth.updateUser({ email }, { emailRedirectTo: back() });
    if (error) {
      // Email already used by another account: send a sign-in link instead.
      const r = await db.auth.signInWithOtp({ email, options: { emailRedirectTo: back(), shouldCreateUser: false } });
      setMsg(r.error ? r.error.message : `Check ${email} for a sign-in link.`);
    } else {
      setMsg(`Check ${email} for a link to confirm it.`);
    }
    setBusy(false);
  };

  return (
    <div className="max-w-[560px]">
      <h1 className="text-[clamp(42px,7vw,68px)]">{heading}</h1>
      {anonymous ? (
        <>
          <p className="mt-2">
            {badges
              ? `You have ${s.collected.length} badge${s.collected.length === 1 ? "" : "s"}, saved on this phone without an account. Sign in to keep them if you switch phones or clear your browser.`
              : "Sign in with Google or an email link to keep your plan on any phone, and get a postcard of your journey after the show."}{" "}
            We only store your email or sign-in id, nothing else.
          </p>
          <Card className="mt-5 grid gap-4">
            <OAuthButtons next="/account" link />
            <form onSubmit={emailLink} className="grid gap-2">
              <label className="grid gap-1 font-medium">
                Or get a link by email
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-11 rounded-control border border-line bg-bg px-3"
                />
              </label>
              <Button variant="ghost" disabled={busy}>
                Email me a link
              </Button>
            </form>
          </Card>
        </>
      ) : (
        <Card className="mt-5">
          <p>
            Signed in as <b>{user?.email ?? "your account"}</b>.{" "}
            {badges ? "Your badges are saved to your account." : "Your plan is saved to your account."}
          </p>
          <Button variant="ghost" className="mt-3" onClick={() => db.auth.signOut()}>
            Sign out
          </Button>
        </Card>
      )}
      <PostcardCard accountEmail={anonymous ? null : (user?.email ?? null)} />
      {msg && (
        <p className="mt-3 text-sm" role="status">
          {msg}
        </p>
      )}
    </div>
  );
}

/** Where the after-show postcard goes, with a way to change or cancel it. */
function PostcardCard({ accountEmail }: { accountEmail: string | null }) {
  const s = useVisitor();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async (value: string | undefined) => {
    setBusy(true);
    const saved = await setPostcard(value);
    visitorStore.set((st) => ({
      ...st,
      postcardEmail: value === "" ? null : (saved ?? value ?? st.postcardEmail),
      postcardDeclined: value === "",
    }));
    setBusy(false);
  };
  return (
    <Card className="mt-5 grid gap-3">
      <h2 className="text-3xl">Your postcard</h2>
      {s.postcardEmail ? (
        <>
          <p>{SIGNIN_COPY.savedAs(s.postcardEmail)}</p>
          <Button variant="ghost" disabled={busy} onClick={() => save("")}>
            Don&apos;t send it
          </Button>
        </>
      ) : accountEmail ? (
        <Button disabled={busy} onClick={() => save(undefined)}>
          Send it to {accountEmail}
        </Button>
      ) : (
        <form
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void save(email.trim().toLowerCase());
          }}
        >
          <label className="grid gap-1 font-medium">
            Get a postcard of your journey by email after the show
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-11 rounded-control border border-line bg-bg px-3"
            />
          </label>
          <Button disabled={busy}>Send me my postcard</Button>
        </form>
      )}
      <p className="text-sm text-muted">{SIGNIN_COPY.fineprint}</p>
    </Card>
  );
}
