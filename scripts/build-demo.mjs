#!/usr/bin/env node
/**
 * Builds the visitor guide as a static demo: plain HTML, JS and CSS in demo-dist/, which any static host can
 * serve (a Vercel static project, Netlify, S3, a USB stick with `npx serve`). It is the "new flow" demo that was
 * shared as a link, made from whatever is on this branch, so it never falls behind the app.
 *
 * What the demo leaves out, because a static site can't run them: the admin, sign-in callbacks, badge taps
 * (/t/...), postcards and the request proxy. The catalog comes from the seed (no database), and every page
 * load starts a fresh visit, so whoever opens the link sees the welcome.
 *
 *   pnpm demo:build                    # writes demo-dist/
 *   DEMO_BASE_PATH=/guide pnpm demo:build   # when it's served from a subfolder
 *
 * It works on a copy in .demo-build/, so the app's own files are never changed.
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const repo = resolve(import.meta.dirname, "..");
const out = resolve(repo, "demo-dist");
// Inside the repo (and git-ignored), so Turbopack can reach node_modules through the link.
const work = resolve(repo, ".demo-build");
const basePath = (process.env.DEMO_BASE_PATH ?? "").replace(/\/$/, "");

// 1. A copy of the app without its build output, sharing node_modules.
const skip = new Set([
  "node_modules",
  ".next",
  ".git",
  ".demo-build",
  "demo-dist",
  "test-results",
  "playwright-report",
  "out",
]);
rmSync(work, { recursive: true, force: true });
mkdirSync(work);
for (const name of readdirSync(repo)) {
  if (!skip.has(name)) cpSync(join(repo, name), join(work, name), { recursive: true });
}
symlinkSync(join(repo, "node_modules"), join(work, "node_modules"), "dir");

// 2. Drop what needs a server.
for (const path of [
  "src/app/admin",
  "src/app/auth",
  "src/app/postcard",
  "src/app/(visitor)/t",
  "src/proxy.ts",
  "src/instrumentation.ts",
  "src/instrumentation-client.ts",
]) {
  rmSync(join(work, path), { recursive: true, force: true });
}

// 3. Static export settings, without Sentry and the PostHog rewrites (they need a server).
writeFileSync(
  join(work, "next.config.ts"),
  `import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  basePath: ${JSON.stringify(basePath)},
  turbopack: {
    root: ${JSON.stringify(repo)},
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
`,
);

// 4. Metadata routes are built once, and every page of a dynamic route has to be listed up front.
for (const file of ["src/app/manifest.ts", "src/app/robots.ts", "src/app/sitemap.ts"]) {
  const path = join(work, file);
  if (existsSync(path) && !readFileSync(path, "utf8").includes("export const dynamic")) {
    writeFileSync(path, `export const dynamic = "force-static";\n${readFileSync(path, "utf8")}`);
  }
}
const addParams = (file, body) => {
  const path = join(work, file);
  const src = readFileSync(path, "utf8");
  if (!src.includes("generateStaticParams")) writeFileSync(path, `${src}\n${body}\n`);
};
addParams(
  "src/app/(visitor)/projects/[n]/page.tsx",
  `export const dynamicParams = false;
export async function generateStaticParams() {
  const { SEED_CATALOG } = await import("@/lib/domain/seed");
  return SEED_CATALOG.projects.map((p) => ({ n: String(p.n) }));
}`,
);
addParams(
  "src/app/(visitor)/g/[gate]/page.tsx",
  `export const dynamicParams = false;
export async function generateStaticParams() {
  const { GATES } = await import("@/lib/domain/seed");
  return GATES.map((g) => ({ gate: g.id }));
}`,
);

// 5. Build with no database or keys, and a fresh visit on every load.
const env = { ...process.env, NEXT_PUBLIC_FRESH_START: "1", NEXT_TELEMETRY_DISABLED: "1" };
for (const key of Object.keys(env)) {
  if (/^(NEXT_PUBLIC_)?(SUPABASE|SENTRY|POSTHOG)/.test(key)) delete env[key];
}
try {
  execFileSync("pnpm", ["exec", "next", "build"], { cwd: work, env, stdio: "inherit" });
  rmSync(out, { recursive: true, force: true });
  cpSync(join(work, "out"), out, { recursive: true });
  console.log(`\nDemo written to ${out}${basePath ? `, for ${basePath}/` : ""}.`);
} finally {
  if (!process.env.DEMO_KEEP_WORK && existsSync(work)) rmSync(work, { recursive: true, force: true });
}
