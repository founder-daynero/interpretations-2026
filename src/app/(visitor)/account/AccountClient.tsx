"use client";
import dynamic from "next/dynamic";

/** The account page talks to Supabase auth in the browser only. */
export const AccountClient = dynamic(() => import("./AccountView").then((m) => m.AccountView), {
  ssr: false,
  loading: () => <p className="text-muted">Loading…</p>,
});
