import type { Metadata } from "next";
import { ProjectList } from "./ProjectList";

export const metadata: Metadata = { title: "All projects" };

export default function ProjectsPage() {
  return <ProjectList />;
}
