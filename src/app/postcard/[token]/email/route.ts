import { buildPostcardEmail } from "@/lib/postcard/email";
import { DEMO_TOKEN, loadPostcard } from "@/lib/postcard/data";

export const dynamic = "force-dynamic";

/**
 * A preview of the postcard email for the sample postcard, for design work: /postcard/<demo token>/email.
 * Real postcards are only ever sent, never served as email HTML.
 */
export async function GET(req: Request, ctx: RouteContext<"/postcard/[token]/email">) {
  const { token } = await ctx.params;
  if (token !== DEMO_TOKEN) return new Response("Not found", { status: 404 });
  const d = await loadPostcard(token);
  if (!d) return new Response("Not found", { status: 404 });
  const { subject, html } = buildPostcardEmail(d, new URL(req.url).origin);
  return new Response(html.replace("<body", `<body data-subject="${subject.replace(/"/g, "&quot;")}"`), {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
