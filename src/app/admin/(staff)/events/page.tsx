import { Check, Field, Flash, Input, Save, Section, field } from "@/components/admin/bits";
import { requireStaff } from "@/lib/admin/auth";
import { getCatalog } from "@/lib/catalog";
import { dateInZone, formatHHMM, minutesInZone } from "@/lib/domain/time";
import type { CampusEvent, Catalog } from "@/lib/domain/types";
import { deleteEvent, saveEvent, setEventCancelled } from "../../actions";

export const metadata = { title: "Events" };

function EventForm({ c, e, teamProject }: { c: Catalog; e?: CampusEvent; teamProject: number | null }) {
  const tz = c.settings.timeZone;
  const start = e ? new Date(e.startsAt) : null;
  return (
    <form action={saveEvent} className="grid gap-3">
      <input type="hidden" name="back" value="/admin/events" />
      {e && <input type="hidden" name="id" value={e.id} />}
      <Field label="Title">
        <Input name="title" required maxLength={80} defaultValue={e?.title} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Day">
          <Input
            name="date"
            type="date"
            required
            min="2026-12-01"
            max="2026-12-31"
            defaultValue={start ? dateInZone(start, tz) : "2026-12-18"}
          />
        </Field>
        <Field label="Start time">
          <Input
            name="time"
            type="time"
            required
            defaultValue={start ? formatHHMM(minutesInZone(start, tz)) : "12:00"}
          />
        </Field>
        <Field label="Length (min)">
          <Input name="duration" type="number" min={5} max={480} required defaultValue={e?.durationMin ?? 30} />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Building">
          <select name="building" className={field} defaultValue={e?.buildingId}>
            {c.buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Room or spot">
          <Input name="room" maxLength={40} defaultValue={e?.room} />
        </Field>
        {teamProject === null ? (
          <Field label="Project (optional)">
            <select name="projectN" className={field} defaultValue={e?.projectN ?? ""}>
              <option value="">None</option>
              {c.projects.map((p) => (
                <option key={p.n} value={p.n}>
                  {p.n}. {p.title}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <p className="self-end text-sm text-muted">Listed under project {teamProject}.</p>
        )}
      </div>
      <Field label="What happens">
        <Input name="description" maxLength={280} defaultValue={e?.description} />
      </Field>
      <fieldset>
        <legend className="mb-1 text-[15px] font-medium">Topics</legend>
        <div className="flex flex-wrap gap-x-4">
          {c.clusters.map((k) => (
            <Check key={k.id} name="clusters" value={k.id} label={k.name} defaultChecked={e?.clusters.includes(k.id)} />
          ))}
        </div>
      </fieldset>
      <div>
        <Save>{e ? "Save changes" : "Publish event"}</Save>
      </div>
    </form>
  );
}

export default async function EventsPage({ searchParams }: PageProps<"/admin/events">) {
  const { msg } = await searchParams;
  const staff = await requireStaff();
  const c = await getCatalog();
  const teamProject = staff.role === "team" ? staff.projectN : null;
  const mine = (e: CampusEvent) => staff.role === "admin" || e.projectN === staff.projectN;
  return (
    <div>
      <Flash msg={msg} />
      <Section title="Add a live event" intro="Published events reach visitors' Live tab within a minute.">
        <EventForm c={c} teamProject={teamProject} />
      </Section>
      <Section title="All events">
        <ul>
          {c.events.map((e) => (
            <li key={e.id} className="border-t border-line py-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <b className={e.cancelled ? "line-through" : ""}>{e.title}</b>
                  <p className="text-sm text-muted">
                    {dateInZone(new Date(e.startsAt), c.settings.timeZone)}{" "}
                    {formatHHMM(minutesInZone(new Date(e.startsAt), c.settings.timeZone))}, {e.durationMin} min ·{" "}
                    {e.buildingId}, {e.room}
                    {e.projectN ? ` · project ${e.projectN}` : ""}
                    {e.cancelled ? " · cancelled" : ""}
                  </p>
                </div>
                {mine(e) && (
                  <div className="flex flex-wrap gap-2">
                    <form action={setEventCancelled}>
                      <input type="hidden" name="back" value="/admin/events" />
                      <input type="hidden" name="id" value={e.id} />
                      <input type="hidden" name="cancelled" value={e.cancelled ? "false" : "true"} />
                      <button className="min-h-10 rounded-control border-2 font-condensed uppercase tracking-[0.05em] border-blue px-3.5 text-sm font-semibold text-blue">
                        {e.cancelled ? "Restore" : "Cancel event"}
                      </button>
                    </form>
                    {staff.role === "admin" && (
                      <form action={deleteEvent}>
                        <input type="hidden" name="back" value="/admin/events" />
                        <input type="hidden" name="id" value={e.id} />
                        <button className="min-h-10 rounded-control border-2 font-condensed uppercase tracking-[0.05em] border-danger px-3.5 text-sm font-semibold text-danger">
                          Delete
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
              {mine(e) && (
                <details className="mt-2">
                  <summary className="min-h-11 cursor-pointer font-semibold">Edit</summary>
                  <EventForm c={c} e={e} teamProject={teamProject} />
                </details>
              )}
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
