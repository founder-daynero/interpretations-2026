import { Check, Field, Flash, Input, Save, Section, field } from "@/components/admin/bits";
import { requireStaff } from "@/lib/admin/auth";
import { getCatalog } from "@/lib/catalog";
import { floorName } from "@/lib/domain/campus";
import { saveProject } from "../../actions";

export const metadata = { title: "Projects and rooms" };

export default async function ProjectsAdmin({ searchParams }: PageProps<"/admin/projects">) {
  const { msg } = await searchParams;
  const staff = await requireStaff();
  const c = await getCatalog();
  const admin = staff.role === "admin";
  const list = admin ? c.projects : c.projects.filter((p) => p.n === staff.projectN);
  const unconfirmed = c.projects.filter((p) => !p.roomConfirmed).length;
  return (
    <div>
      <Flash msg={msg} />
      <Section
        title={admin ? "Projects and rooms" : "Our project"}
        intro={
          admin
            ? `${unconfirmed} of ${c.projects.length} rooms are still unconfirmed; visitors see only the building for those. A team's own edit confirms its room.`
            : "Moving building, room or floor updates the map, routes and posters straight away."
        }
      >
        {list.length === 0 && <p>Your account isn&apos;t linked to a project yet. Ask an organiser.</p>}
        <div className="grid gap-3">
          {list.map((p) => (
            <details key={p.n} open={!admin} className="rounded-card bg-bg p-3">
              <summary className="min-h-11 cursor-pointer font-semibold">
                {p.n}. {p.title}{" "}
                <span className="font-normal text-muted">
                  · {p.buildingId}, {p.room || "no room"}
                  {`, ${floorName(p.floor)}`}
                  {p.roomConfirmed ? "" : " · unconfirmed"}
                </span>
              </summary>
              <form action={saveProject} className="mt-2 grid gap-3">
                <input type="hidden" name="back" value="/admin/projects" />
                <input type="hidden" name="n" value={p.n} />
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Building">
                    <select name="building" className={field} defaultValue={p.buildingId}>
                      {c.buildings.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Room">
                    <Input name="room" maxLength={40} defaultValue={p.room} />
                  </Field>
                  <Field label="Floor (0 = ground; a room number like 501 sets it)">
                    <Input name="floor" type="number" min={0} max={5} defaultValue={p.floor} />
                  </Field>
                </div>
                <Field label="One-line description">
                  <Input name="oneLiner" maxLength={200} defaultValue={p.oneLiner} />
                </Field>
                <div className="flex flex-wrap gap-x-5">
                  <Check name="stepFree" label="Step-free access" defaultChecked={p.stepFree} />
                  {admin && <Check name="roomConfirmed" label="Room confirmed" defaultChecked={p.roomConfirmed} />}
                </div>
                {admin && (
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Short title">
                      <Input name="title" maxLength={60} defaultValue={p.title} />
                    </Field>
                    <Field label="Mascot image URL">
                      <Input name="mascotUrl" type="url" defaultValue={p.mascotUrl ?? ""} />
                    </Field>
                    <Field label="Poster image URL">
                      <Input name="posterUrl" type="url" defaultValue={p.posterUrl ?? ""} />
                    </Field>
                  </div>
                )}
                <div>
                  <Save />
                </div>
              </form>
            </details>
          ))}
        </div>
      </Section>
    </div>
  );
}
