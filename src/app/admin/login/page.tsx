import type { Metadata } from "next";
import { getStaff } from "@/lib/admin/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { OAuthButtons } from "@/components/OAuthButtons";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Team login", robots: { index: false } };

/** Why the person is back on this page: a failed email link, or signed in with an email not on the team list. */
async function notice(authError: string | undefined): Promise<string | null> {
  if (authError)
    return `That sign-in link didn't work (${authError}). Links expire after an hour and work once, in the browser you asked from. Ask for a new one below.`;
  const db = await supabaseServer();
  if (!db) return null;
  const { data } = await db.auth.getUser();
  const email = data.user && !data.user.is_anonymous ? data.user.email : null;
  if (!email || (await getStaff())) return null;
  // Say exactly why access was refused, so a setup problem is visible without digging in logs.
  const { data: row, error } = await db
    .from("team_members")
    .select("role")
    .eq("email", email.toLowerCase())
    .maybeSingle();
  if (error)
    return `You're signed in as ${email}, but the team list couldn't be read: ${error.message} (${error.code}).`;
  if (row)
    return `You're signed in as ${email} and on the team list with role "${row.role}", which doesn't open the admin.`;
  return `You're signed in as ${email}, but that email isn't on the team list yet. An organiser adds it under Team accounts.`;
}

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { auth_error } = await searchParams;
  const msg = await notice(typeof auth_error === "string" ? auth_error : undefined);
  return (
    <main className="mx-auto max-w-[440px] px-4 py-12">
      <h1 className="text-4xl font-extrabold">Team login</h1>
      <p className="mt-2 mb-4 text-sm text-muted">
        For class teams and organisers: add live events and keep rooms up to date.
      </p>
      {msg && (
        <p role="status" className="mb-4 rounded-control border-[1.5px] border-line bg-panel p-3 text-sm">
          {msg}
        </p>
      )}
      <div className="grid gap-3">
        <OAuthButtons next="/admin" />
        <LoginForm />
      </div>
    </main>
  );
}
