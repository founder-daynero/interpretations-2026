import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { AUTH_NEXT_COOKIE } from "@/lib/env";
import { publicOrigin } from "@/lib/origin";
import { safeNext } from "@/lib/safe-redirect";
import { supabaseServer } from "@/lib/supabase/server";

/** Return point for Google sign-in, magic links and email-change confirmations. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const origin = publicOrigin(request.headers) ?? request.nextUrl.origin;
  // A link that lost its ?next= (sent to the Site URL instead) falls back to where sign-in started.
  // Only a path on this site is accepted (see safeNext); anything else goes to the plan.
  const nextParam = searchParams.get("next") ?? request.cookies.get(AUTH_NEXT_COOKIE)?.value ?? "/account";
  const next = safeNext(nextParam, origin, "/");
  const db = await supabaseServer();
  if (!db) return NextResponse.redirect(new URL(next, origin));

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const { error } = code
    ? await db.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await db.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error("missing code") };

  // A failed team sign-in goes back to the login page, which shows the reason.
  const dest = new URL(error && next.startsWith("/admin") ? "/admin/login" : next, origin);
  if (error) dest.searchParams.set("auth_error", error.message);
  return NextResponse.redirect(dest);
}
