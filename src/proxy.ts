import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/env";

/**
 * Keeps the Supabase auth cookies fresh on navigation (see @supabase/ssr). Does nothing in demo
 * mode. Only runs on pages that use the session: the account page, the auth callback and the admin.
 * On the home page it only forwards sign-in links: Supabase sends a link to its Site URL (the home
 * page) when the requested return address isn't on its allow list.
 *
 * /site (the exhibition's website, proxied from next.config.ts) goes on to /site/: its page loads
 * fonts/… and assets/… by relative path, which only resolve under /site/ with the slash. The browser
 * keeps a #hash such as #intersections across the redirect. (A redirect in next.config.ts can't tell
 * /site from /site/, so it would loop.)
 */
export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (pathname === "/site") {
    // A plain URL: NextURL would drop the trailing slash again and loop.
    const site = new URL(request.url);
    site.pathname = "/site/";
    return NextResponse.redirect(site);
  }
  if (pathname === "/") {
    if (!searchParams.has("code") && !searchParams.has("token_hash")) return NextResponse.next();
    const callback = request.nextUrl.clone();
    callback.pathname = "/auth/callback";
    return NextResponse.redirect(callback);
  }
  const url = SUPABASE_URL;
  const key = SUPABASE_ANON_KEY;
  let response = NextResponse.next({ request });
  if (!url || !key) return response;
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: ["/", "/site", "/account/:path*", "/admin/:path*", "/auth/:path*"],
};
