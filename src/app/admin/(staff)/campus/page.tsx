import { Check, Field, Flash, Input, Save, Section, field } from "@/components/admin/bits";
import { requireAdmin } from "@/lib/admin/auth";
import { getCatalog } from "@/lib/catalog";
import { formatClipLines } from "@/lib/domain/clips";
import { saveBuilding, saveGate, saveSettings, saveZone } from "../../actions";

export const metadata = { title: "Campus and settings" };

export default async function CampusAdmin({ searchParams }: PageProps<"/admin/campus">) {
  const { msg } = await searchParams;
  await requireAdmin();
  const c = await getCatalog();
  const s = c.settings;
  const hidden = <input type="hidden" name="back" value="/admin/campus" />;
  return (
    <div>
      <Flash msg={msg} />
      <Section
        title="Scale, timing and fairness"
        intro="The campus model is traced from last year's plan. Measure one real distance (for example the courtyard's length, about 35 plan units) and set metres per unit = metres ÷ 35. Every walking time updates."
      >
        <form action={saveSettings} className="grid gap-3 sm:grid-cols-3">
          {hidden}
          <Field label="Metres per plan unit">
            <Input name="metresPerUnit" type="number" step="0.01" min="0.1" defaultValue={s.metresPerUnit} />
          </Field>
          <Field label="Walking pace (m per min)">
            <Input name="walkMetresPerMinute" type="number" min="10" defaultValue={s.walkMetresPerMinute} />
          </Field>
          <Field label="Minutes per floor">
            <Input name="minutesPerFloor" type="number" step="0.5" min="0" defaultValue={s.minutesPerFloor} />
          </Field>
          <Field label="Minutes at each project">
            <Input name="visitMinutes" type="number" min="1" defaultValue={s.visitMinutes} />
          </Field>
          <Field label="Opens">
            <Input name="opensAt" type="time" defaultValue={s.opensAt} />
          </Field>
          <Field label="Closes">
            <Input name="closesAt" type="time" defaultValue={s.closesAt} />
          </Field>
          <Field label="Min minutes from gate to first badge">
            <Input name="minMinutesGateToBadge" type="number" min="0" defaultValue={s.minMinutesGateToBadge} />
          </Field>
          <Field label="Min seconds between badges">
            <Input name="minSecondsBetweenBadges" type="number" min="0" defaultValue={s.minSecondsBetweenBadges} />
          </Field>
          <Field label="Balance strength (0 = interests only)">
            <Input name="fairnessLambda" type="number" step="0.1" min="0" max="5" defaultValue={s.fairnessLambda} />
          </Field>
          <div className="sm:col-span-3">
            <Save />
          </div>
        </form>
      </Section>
      <Section
        title="Gates"
        intro="North and West are guesses from the plan. Confirm the ones that exist and switch off the rest."
      >
        <div className="grid gap-2">
          {c.gates.map((g) => (
            <form key={g.id} action={saveGate} className="flex flex-wrap items-end gap-3 border-t border-line pt-2">
              {hidden}
              <input type="hidden" name="id" value={g.id} />
              <Field label={`Name (${g.id})`}>
                <Input name="name" defaultValue={g.name} required />
              </Field>
              <Check name="confirmed" label="Confirmed" defaultChecked={g.confirmed} />
              <Check name="active" label="In use" defaultChecked={g.active} />
              <Save />
            </form>
          ))}
        </div>
      </Section>
      <Section
        title="Buildings"
        intro="Mark upper floors and lifts so routes add stair time and the step-free information is right."
      >
        <div className="grid gap-2">
          {c.buildings.map((b) => (
            <form key={b.id} action={saveBuilding} className="flex flex-wrap items-end gap-3 border-t border-line pt-2">
              {hidden}
              <input type="hidden" name="id" value={b.id} />
              <Field label="Name">
                <Input name="name" defaultValue={b.name} required />
              </Field>
              <Field label="Floors above ground">
                <Input name="upperFloors" type="number" min={0} max={6} defaultValue={b.upperFloors} />
              </Field>
              <Check name="hasLift" label="Lift" defaultChecked={b.hasLift} />
              <Save />
            </form>
          ))}
        </div>
      </Section>
      <Section
        title="360° video and 3D scans"
        intro="Paste a public URL for each area (Supabase Storage or any file host). 360° files are equirectangular (2:1) JPEG or MP4 under 50 MB; scans are .splat, .ply or .spz under 15 MB. For one take per floor, list them under Floors, one per line as Label | URL. Visitors then pick a floor, and the single 360° URL is ignored."
      >
        <div className="grid gap-2">
          {c.zones.map((z) => (
            <form
              key={z.id}
              action={saveZone}
              className="grid gap-3 border-t border-line pt-2 sm:grid-cols-[1fr_8em_1fr_auto] sm:items-end"
            >
              {hidden}
              <input type="hidden" name="id" value={z.id} />
              <Field label={`${z.name}: 360° URL`}>
                <Input name="panoUrl" type="url" defaultValue={z.panoUrl ?? ""} />
              </Field>
              <Field label="Type">
                <select name="panoKind" className={field} defaultValue={z.panoKind ?? ""}>
                  <option value="">None</option>
                  <option value="image">Photo</option>
                  <option value="video">Video</option>
                </select>
              </Field>
              <Field label="Splat URL">
                <Input name="splatUrl" type="url" defaultValue={z.splatUrl ?? ""} />
              </Field>
              <Save />
              <div className="sm:col-span-4">
                <Field label={`${z.name}: floors (one per line, Label | URL)`}>
                  <textarea
                    name="clips"
                    rows={Math.max(3, z.clips.length + 1)}
                    className={`${field} font-mono text-[13px]`}
                    defaultValue={formatClipLines(z.clips)}
                    placeholder={
                      "Ground floor | https://…/Ras_GroundFloor_web.mp4\n1st floor | https://…/Ras_1stFloor_web.mp4"
                    }
                  />
                </Field>
              </div>
            </form>
          ))}
        </div>
      </Section>
    </div>
  );
}
