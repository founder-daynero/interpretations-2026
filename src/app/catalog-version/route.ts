import { catalogVersion, getCatalog } from "@/lib/catalog";

export const dynamic = "force-dynamic";

/**
 * The catalogue's fingerprint, polled by open pages about once a minute (see src/lib/visitor/live-updates.ts).
 * Served from the 30-second server cache, so polling never reaches the database.
 */
export async function GET() {
  const v = catalogVersion(await getCatalog());
  return Response.json({ v }, { headers: { "cache-control": "no-store" } });
}
