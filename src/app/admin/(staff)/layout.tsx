import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/admin/auth";

export const metadata: Metadata = {
  title: { default: "Team dashboard", template: "%s · Team dashboard" },
  robots: { index: false },
};

export default async function StaffLayout({ children }: LayoutProps<"/admin">) {
  const staff = await requireStaff();
  const links = [
    { href: "/admin", label: "Overview" },
    { href: "/admin/events", label: "Events" },
    { href: "/admin/projects", label: staff.role === "admin" ? "Projects and rooms" : "Our project" },
    ...(staff.role === "admin"
      ? [
          { href: "/admin/campus", label: "Campus and settings" },
          { href: "/admin/tags", label: "Tags and QR codes" },
          { href: "/admin/team", label: "Team accounts" },
          { href: "/admin/reports", label: "Reports" },
        ]
      : []),
  ];
  return (
    <div className="mx-auto max-w-[1200px] px-[max(3vw,16px)] py-5">
      <header className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-3">
        <Link href="/admin" className="font-display text-2xl font-extrabold text-ink no-underline">
          Team dashboard
        </Link>
        <span className="text-sm text-muted">
          {staff.email} · {staff.role === "admin" ? "organiser" : `project ${staff.projectN ?? "?"}`} ·{" "}
          <Link href="/">Visitor app</Link>
        </span>
      </header>
      {staff.demo && (
        <p className="mt-3 rounded-control bg-coral px-4 py-2 font-semibold text-fixed-ink">
          Demo mode: Supabase isn&apos;t connected, so this shows the seed data and nothing is saved.
        </p>
      )}
      <nav className="mt-3 flex flex-wrap gap-2" aria-label="Dashboard sections">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="rounded-control border-2 font-condensed uppercase tracking-[0.05em] border-blue px-3.5 py-2 text-sm font-semibold text-blue no-underline"
          >
            {l.label}
          </Link>
        ))}
      </nav>
      <main className="mt-5">{children}</main>
    </div>
  );
}
