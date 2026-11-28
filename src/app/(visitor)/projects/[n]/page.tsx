import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCatalog } from "@/lib/catalog";
import { ProjectDetail } from "./ProjectDetail";

export async function generateMetadata({ params }: PageProps<"/projects/[n]">): Promise<Metadata> {
  const { n } = await params;
  const p = (await getCatalog()).projects.find((x) => x.n === Number(n));
  return p ? { title: p.title, description: p.oneLiner } : {};
}

export default async function ProjectPage({ params }: PageProps<"/projects/[n]">) {
  const { n } = await params;
  const p = (await getCatalog()).projects.find((x) => x.n === Number(n));
  if (!p) notFound();
  return (
    <Suspense>
      <ProjectDetail id={p.id} />
    </Suspense>
  );
}
