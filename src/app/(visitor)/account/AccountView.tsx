"use client";
import type { User } from "@supabase/supabase-js";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button, Card } from "@/components/ui";
import { AUTH_NEXT_COOKIE } from "@/lib/env";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { useVisitor } from "@/lib/visitor/hooks";
import { ensureSession } from "@/lib/visitor/sync";

/**
 * Optional sign-in. Every visitor already has an anonymous account; linking Google or confirming an
 * email turns it into a permanent one with the same id, so badges carry over. Signing in on a new
 * phone loads the badges saved to that account.
 */
export function AccountView() {
  const db = supabaseBrowser();
  const s = useVisitor();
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
        <h1 className="text-3xl font-extrabold">Save your badges</h1>
        <p className="mt-2">
          Sign-in turns on once the live database is connected. Your badges are saved on this phone for now.
        </p>
      </Card>
    );
  }

  const back = () => {
    document.cookie = `${AUTH_NEXT_COOKIE}=/account; path=/; max-age=3600; samesite=lax`;
    return `${location.origin}/auth/callback?next=/account`;
  };
  const anonymous = !user || user.is_anonymous;

  const google = async () => {
    setBusy(true);
    const { error } = await db.auth.linkIdentity({ provider: "google", options: { redirectTo: back() } });
    if (error) {
      // The Google account already belongs to another visitor: sign in to it instead.
      const r = await db.auth.signInWithOAuth({ provider: "google", options: { redirectTo: back() } });
      if (r.error) setMsg(r.error.message);
    }
    setBusy(false);
  };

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
      <h1 className="text-[clamp(32px,4.4vw,48px)] font-extrabold">Save your badges</h1>
      {anonymous ? (
        <>
          <p className="mt-2">
            You have {s.collected.length} badge{s.collected.length === 1 ? "" : "s"}, saved on this phone without an
            account. Sign in to keep them if you switch phones or clear your browser. We only store your email or Google
            id, nothing else.
          </p>
          <Card className="mt-5 grid gap-4">
            <Button onClick={google} disabled={busy}>
              Continue with Google
            </Button>
            <form onSubmit={emailLink} className="grid gap-2">
              <label className="grid gap-1 font-medium">
                Or get a link by email
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-11 rounded-xl border-[1.5px] border-line bg-bg px-3"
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
            Signed in as <b>{user?.email ?? "Google account"}</b>. Your badges are saved to your account.
          </p>
          <Button variant="ghost" className="mt-3" onClick={() => db.auth.signOut()}>
            Sign out
          </Button>
        </Card>
      )}
      {msg && (
        <p className="mt-3 text-sm" role="status">
          {msg}
        </p>
      )}
    </div>
  );
}
