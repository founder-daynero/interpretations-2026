import { SEED_CATALOG } from "@/lib/domain/seed";

/** Placeholder home page. The visitor app replaces this in a later PR. */
export default function Home() {
  const { projects, clusters } = SEED_CATALOG;
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-4xl font-extrabold">Interpretations 2026</h1>
      <p className="mt-2 text-muted">
        SMI Interim exhibition, 18 and 19 December 2026. {projects.length} projects in {clusters.length} clusters.
      </p>
      <ol className="mt-6 grid gap-2">
        {projects.map((p) => (
          <li key={p.id} className="rounded-lg bg-panel px-3 py-2">
            <b>{p.n}.</b> {p.title} <span className="text-muted">· {p.oneLiner}</span>
          </li>
        ))}
      </ol>
    </main>
  );
}
