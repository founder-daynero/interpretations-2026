"use client";
import { useState, type FormEvent } from "react";
import { OAuthButtons } from "@/components/OAuthButtons";
import { Button } from "@/components/ui";
import { track } from "@/lib/analytics";
import { SIGNIN_COPY as T } from "@/lib/copy";
import { setPostcard } from "@/lib/visitor/sync";
import { visitorStore } from "@/lib/visitor/state";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * Welcome-screen sign-in: email, Google (and Apple when set up), or guest. Email here only saves
 * where the postcard goes, with no inbox step, so nobody gets stuck at the gate; the visitor keeps
 * their anonymous session on this phone. The Account page can still send a link to move badges to
 * another phone.
 */
export function SignInStep({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const done = (method: "email" | "guest", postcardEmail: string | null) => {
    visitorStore.set((s) => ({ ...s, signinDone: true, postcardEmail: postcardEmail ?? s.postcardEmail }));
    track({ name: "signin_chosen", method });
    onDone();
  };

  const withEmail = async (e: FormEvent) => {
    e.preventDefault();
    const typed = email.trim().toLowerCase();
    if (!EMAIL.test(typed)) {
      setMsg("That email doesn't look quite right.");
      return;
    }
    setBusy(true);
    // Offline or demo mode: keep it on the phone; the Account page can save it later.
    const saved = await setPostcard(typed);
    setBusy(false);
    done("email", saved ?? typed);
  };

  return (
    <>
      <h1 className="text-[clamp(40px,8vw,84px)] font-extrabold">{T.heading}</h1>
      <p className="max-w-[44ch] text-[19px]">{T.intro}</p>
      <div className="grid max-w-[420px] gap-3">
        <p className="rounded-card border-[1.5px] border-dashed border-on-blue p-3.5 font-semibold">{T.surprise}</p>
        <OAuthButtons
          next="/start?step=swipe&signedin=1"
          link
          variant="onBlue"
          onStart={(method) => track({ name: "signin_chosen", method })}
        />
        <form onSubmit={withEmail} className="grid gap-2">
          <label className="grid gap-1 font-semibold">
            {T.emailLabel}
            <input
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-11 rounded-control border-0 bg-on-blue px-3 text-blue"
            />
          </label>
          <Button variant="onBlue" disabled={busy}>
            {T.emailButton}
          </Button>
        </form>
        <p className="text-sm opacity-85">{T.fineprint}</p>
        {msg && (
          <p className="text-sm font-semibold" role="status">
            {msg}
          </p>
        )}
        <button
          type="button"
          className="min-h-11 justify-self-start font-semibold underline underline-offset-4"
          onClick={() => done("guest", null)}
        >
          {T.guestButton}
        </button>
      </div>
    </>
  );
}
