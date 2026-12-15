"use client";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";

export interface Account {
  /** True once the visitor signed in with Google or a confirmed email (not the silent anonymous account). */
  signedIn: boolean;
  /** A short name to greet them by: their Google first name, else the start of their email. */
  name: string | null;
}

const OUT: Account = { signedIn: false, name: null };

/** Whether the visitor is signed in, kept current as they sign in or out. */
export function useAccount(): Account {
  const [account, setAccount] = useState<Account>(OUT);
  useEffect(() => {
    const db = supabaseBrowser();
    if (!db) return;
    const read = (user: { is_anonymous?: boolean; email?: string; user_metadata?: Record<string, unknown> } | null) => {
      if (!user || user.is_anonymous || !user.email) return setAccount(OUT);
      const full = (user.user_metadata?.full_name ?? user.user_metadata?.name) as string | undefined;
      setAccount({ signedIn: true, name: full?.trim().split(/\s+/)[0] ?? user.email.split("@")[0] });
    };
    void db.auth.getSession().then(({ data }) => read(data.session?.user ?? null));
    const { data } = db.auth.onAuthStateChange((_e, session) => read(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  return account;
}
