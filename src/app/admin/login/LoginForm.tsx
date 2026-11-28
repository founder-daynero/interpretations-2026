"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui";
import { AUTH_NEXT_COOKIE, SUPABASE_URL } from "@/lib/env";
import { supabaseBrowser } from "@/lib/supabase/browser";

/** The Supabase project ref (the public subdomain), shown with sign-in errors. */
const SUPABASE_PROJECT = SUPABASE_URL.replace(/^https?:\/\//, "").split(".")[0] || "none";

const input = "min-h-11 rounded-control border-[1.5px] border-line bg-bg px-3";

export function LoginForm() {
  const router = useRouter();
  const [typed, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const signIn = async (e: FormEvent) => {
    e.preventDefault();
    const db = supabaseBrowser();
    if (!db) return router.push("/admin");
    setBusy(true);
    setMsg(null);
    const email = typed.trim().toLowerCase();
    if (db && (await db.auth.getUser()).data.user?.is_anonymous) await db.auth.signOut();
    if (password) {
      const { error } = await db.auth.signInWithPassword({ email, password });
      if (error) {
        const plain =
          error.message === "Invalid login credentials"
            ? "That email and password don't match an account. Check both, or leave the password empty to get a link by email."
            : error.message;
        // The raw code, status and project make a failed sign-in diagnosable from a screenshot.
        setMsg(`${plain} (${error.code ?? "no code"}, ${error.status ?? "?"}, project ${SUPABASE_PROJECT})`);
      } else router.push("/admin");
    } else {
      document.cookie = `${AUTH_NEXT_COOKIE}=/admin; path=/; max-age=3600; samesite=lax`;
      const { error } = await db.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${location.origin}/auth/callback?next=/admin` },
      });
      setMsg(error ? error.message : `Check ${email} for a sign-in link.`);
    }
    setBusy(false);
  };

  return (
    <form onSubmit={signIn} className="grid gap-3 rounded-card bg-panel p-5">
      <label className="grid gap-1 font-medium">
        Team email
        <input
          className={input}
          type="email"
          required
          autoComplete="username"
          value={typed}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <div className="grid gap-1">
        <label htmlFor="password" className="font-medium">
          Password <span className="text-sm font-normal text-muted">Leave empty to get a link by email instead.</span>
        </label>
        <div className="relative">
          <input
            id="password"
            className={`${input} w-full pr-20`}
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-pressed={showPassword}
            aria-controls="password"
            className="absolute inset-y-0 right-1 my-auto h-9 rounded-lg px-3 text-sm font-semibold text-muted hover:text-ink"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </div>
      <Button disabled={busy}>{password ? "Log in" : "Email me a link"}</Button>
      {msg && (
        <p className="text-sm" role="status">
          {msg}
        </p>
      )}
    </form>
  );
}
