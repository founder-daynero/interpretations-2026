import "server-only";
import { redirect } from "next/navigation";
import { HAS_SUPABASE } from "@/lib/env";
import { supabaseServer } from "@/lib/supabase/server";

export interface Staff {
  email: string;
  role: "admin" | "team";
  projectN: number | null;
  /** True in demo mode (no Supabase): pages render seed data and saving is disabled. */
  demo: boolean;
}

/** The signed-in team member, or null. Access comes from the team_members table, not from sign-in alone. */
export async function getStaff(): Promise<Staff | null> {
  if (!HAS_SUPABASE) return { email: "demo@example.com", role: "admin", projectN: null, demo: true };
  const db = await supabaseServer();
  if (!db) return null;
  const { data: auth } = await db.auth.getUser();
  const email = auth.user?.email?.toLowerCase();
  if (!email || auth.user?.is_anonymous) return null;
  const { data } = await db.from("team_members").select("role, project_n").eq("email", email).maybeSingle();
  if (!data) return null;
  return { email, role: data.role, projectN: data.project_n, demo: false };
}

export async function requireStaff(): Promise<Staff> {
  const staff = await getStaff();
  if (!staff) redirect("/admin/login");
  return staff;
}

export async function requireAdmin(): Promise<Staff> {
  const staff = await requireStaff();
  if (staff.role !== "admin") redirect("/admin?msg=" + encodeURIComponent("Only organisers can open that page."));
  return staff;
}
