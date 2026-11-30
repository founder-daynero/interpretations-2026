import { Field, Flash, Input, Save, Section, field } from "@/components/admin/bits";
import { requireAdmin } from "@/lib/admin/auth";
import { getCatalog } from "@/lib/catalog";
import { supabaseServer } from "@/lib/supabase/server";
import { removeTeamMember, saveTeamMember } from "../../actions";

export const metadata = { title: "Team accounts" };

export default async function TeamAdmin({ searchParams }: PageProps<"/admin/team">) {
  const { msg } = await searchParams;
  await requireAdmin();
  const c = await getCatalog();
  const db = await supabaseServer();
  const members =
    ((db
      ? (await db.from("team_members").select("email, role, project_n, display_name").order("project_n")).data
      : []) as { email: string; role: string; project_n: number | null; display_name: string | null }[] | null) ?? [];
  const back = <input type="hidden" name="back" value="/admin/team" />;
  return (
    <div>
      <Flash msg={msg} />
      <Section
        title="Add a team account"
        intro="One account per class team. They sign in at /admin/login with this email, by password or an emailed link. To give a team a password, create the user in Supabase (Authentication → Users → Add user) with the same email."
      >
        <form action={saveTeamMember} className="grid gap-3 sm:grid-cols-4 sm:items-end">
          {back}
          <Field label="Email">
            <Input name="email" type="email" required />
          </Field>
          <Field label="Name (optional)">
            <Input name="name" />
          </Field>
          <Field label="Role">
            <select name="role" className={field} defaultValue="team">
              <option value="team">Class team</option>
              <option value="admin">Organiser</option>
            </select>
          </Field>
          <Field label="Project (class teams)">
            <select name="projectN" className={field} defaultValue="">
              <option value="">None</option>
              {c.projects.map((p) => (
                <option key={p.n} value={p.n}>
                  {p.n}. {p.title}
                </option>
              ))}
            </select>
          </Field>
          <div>
            <Save>Add</Save>
          </div>
        </form>
      </Section>
      <Section title={`Accounts (${members.length})`}>
        <ul>
          {members.map((m) => (
            <li key={m.email} className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-2">
              <span>
                <b>{m.display_name ?? m.email}</b>{" "}
                <span className="text-sm text-muted">
                  {m.email} · {m.role === "admin" ? "organiser" : `project ${m.project_n ?? "not set"}`}
                </span>
              </span>
              <form action={removeTeamMember}>
                {back}
                <input type="hidden" name="email" value={m.email} />
                <button className="min-h-10 rounded-control border-2 font-condensed uppercase tracking-[0.05em] border-danger px-3.5 text-sm font-semibold text-danger">
                  Remove
                </button>
              </form>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
