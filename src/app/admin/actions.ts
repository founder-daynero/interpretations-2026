"use server";
/**
 * Team dashboard writes. Every write runs as the signed-in user, so the database's row level
 * security decides what is allowed (organisers: everything; class teams: their own project and
 * events). The checks here only give friendlier messages.
 */
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getStaff, type Staff } from "@/lib/admin/auth";
import { CATALOG_TAG } from "@/lib/catalog";
import { floorFromRoom } from "@/lib/domain/campus";
import { parseClipLines } from "@/lib/domain/clips";
import { CLUSTER_IDS, type RoomPin } from "@/lib/domain/types";
import { showsBuilding } from "@/lib/streetview/walks";
import { WALK_DATA } from "@/lib/streetview/walks.data";
import { supabaseServer } from "@/lib/supabase/server";
import { sendPendingPostcards, senderMissing } from "@/lib/postcard/send";
import { demoPostcard } from "@/lib/postcard/data";
import { buildPostcardEmail } from "@/lib/postcard/email";
import { sendBatch } from "@/lib/postcard/mailer";
import { SITE_URL } from "@/lib/env";

type Db = NonNullable<Awaited<ReturnType<typeof supabaseServer>>>;

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => Number(f.get(k));
const bool = (f: FormData, k: string) => f.get(k) === "on" || f.get(k) === "true";
const back = (f: FormData) => {
  const b = str(f, "back");
  return b.startsWith("/admin") ? b : "/admin";
};

function done(path: string, msg: string): never {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}msg=${encodeURIComponent(msg)}`);
}

async function run(
  f: FormData,
  opts: { admin?: boolean },
  fn: (db: Db, staff: Staff) => Promise<string | { error: { message: string } | null }>,
) {
  const path = back(f);
  const staff = await getStaff();
  if (!staff) redirect("/admin/login");
  if (staff.demo) done(path, "Demo mode: connect Supabase to save changes.");
  if (opts.admin && staff.role !== "admin") done(path, "Only organisers can do that.");
  const db = await supabaseServer();
  if (!db) done(path, "Database unavailable.");
  const r = await fn(db, staff);
  if (typeof r !== "string" && r.error) done(path, `Not saved: ${r.error.message}`);
  updateTag(CATALOG_TAG);
  done(path, typeof r === "string" ? r : "Saved. Visitors see it within a minute.");
}

/** "2026-12-18" + "14:30" in the show's time zone (IST, UTC+05:30) to an ISO timestamp. */
const toIso = (date: string, time: string) => `${date}T${time}:00+05:30`;

export async function saveEvent(f: FormData) {
  await run(f, {}, async (db, staff) => {
    const projectN = staff.role === "team" ? staff.projectN : str(f, "projectN") ? num(f, "projectN") : null;
    if (staff.role === "team" && !projectN) return "Your account isn't linked to a project yet. Ask an organiser.";
    const clusters = f
      .getAll("clusters")
      .map(String)
      .filter((c) => (CLUSTER_IDS as readonly string[]).includes(c));
    const row = {
      title: str(f, "title").slice(0, 80),
      description: str(f, "description").slice(0, 280),
      starts_at: toIso(str(f, "date"), str(f, "time")),
      duration_min: Math.max(5, Math.min(480, num(f, "duration") || 30)),
      building_id: str(f, "building"),
      room: str(f, "room").slice(0, 40),
      clusters,
      project_n: projectN,
      cancelled: bool(f, "cancelled"),
    };
    if (!row.title) return "Give the event a title.";
    const id = str(f, "id");
    return id ? db.from("events").update(row).eq("id", id) : db.from("events").insert(row);
  });
}

export async function setEventCancelled(f: FormData) {
  await run(f, {}, async (db) =>
    db
      .from("events")
      .update({ cancelled: bool(f, "cancelled") })
      .eq("id", str(f, "id")),
  );
}

export async function deleteEvent(f: FormData) {
  await run(f, { admin: true }, async (db) => db.from("events").delete().eq("id", str(f, "id")));
}

export async function saveProject(f: FormData) {
  await run(f, {}, async (db, staff) => {
    const n = num(f, "n");
    if (staff.role === "team" && n !== staff.projectN) return "You can only edit your own project.";
    const row: Record<string, unknown> = {
      building_id: str(f, "building"),
      room: str(f, "room").slice(0, 40),
      // A numbered room says its floor (501 is on floor 5); otherwise use the floor field, 0 = ground.
      floor: floorFromRoom(str(f, "room")) ?? Math.min(5, Math.max(0, num(f, "floor") || 0)),
      step_free: bool(f, "stepFree"),
      one_liner: str(f, "oneLiner").slice(0, 200),
    };
    if (staff.role === "admin") {
      row.room_confirmed = bool(f, "roomConfirmed");
      if (str(f, "title")) row.title = str(f, "title").slice(0, 60);
      row.mascot_url = str(f, "mascotUrl") || null;
      row.poster_url = str(f, "posterUrl") || null;
    }
    return db.from("projects").update(row).eq("n", n);
  });
}

export async function saveGate(f: FormData) {
  await run(f, { admin: true }, async (db) =>
    db
      .from("gates")
      .update({ name: str(f, "name"), confirmed: bool(f, "confirmed"), active: bool(f, "active") })
      .eq("id", str(f, "id")),
  );
}

export async function saveBuilding(f: FormData) {
  await run(f, { admin: true }, async (db) =>
    db
      .from("buildings")
      .update({
        name: str(f, "name"),
        upper_floors: Math.max(0, num(f, "upperFloors") || 0),
        has_lift: bool(f, "hasLift"),
      })
      .eq("id", str(f, "id")),
  );
}

export async function saveZone(f: FormData) {
  await run(f, { admin: true }, async (db) => {
    const kind = str(f, "panoKind");
    return db
      .from("media_zones")
      .update({
        pano_url: str(f, "panoUrl") || null,
        pano_kind: kind === "image" || kind === "video" ? kind : null,
        splat_url: str(f, "splatUrl") || null,
        clips: parseClipLines(str(f, "clips")),
      })
      .eq("id", str(f, "id"));
  });
}

const SETTING_KEYS = [
  "metresPerUnit",
  "walkMetresPerMinute",
  "minutesPerFloor",
  "visitMinutes",
  "minMinutesGateToBadge",
  "minSecondsBetweenBadges",
  "fairnessLambda",
] as const;

export async function saveSettings(f: FormData) {
  await run(f, { admin: true }, async (db) => {
    const { data } = await db.from("settings").select("data").maybeSingle();
    const next: Record<string, unknown> = { ...(data?.data ?? {}) };
    for (const k of SETTING_KEYS) {
      const v = Number(f.get(k));
      if (Number.isFinite(v) && v >= 0) next[k] = v;
    }
    for (const k of ["opensAt", "closesAt"] as const) if (/^\d{2}:\d{2}$/.test(str(f, k))) next[k] = str(f, k);
    return db.from("settings").update({ data: next, updated_at: new Date().toISOString() }).eq("id", true);
  });
}

export async function addTag(f: FormData) {
  await run(f, { admin: true }, async (db) =>
    db.from("badge_tags").insert({ project_n: num(f, "projectN"), label: str(f, "label") || "Spare" }),
  );
}

export async function rotateTag(f: FormData) {
  await run(f, { admin: true }, async (db) => {
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    const r = await db.from("badge_tags").update({ token }).eq("id", str(f, "id"));
    return r.error ? r : "New token made. Rewrite that tag and reprint its QR code.";
  });
}

export async function setTagActive(f: FormData) {
  await run(f, { admin: true }, async (db) =>
    db
      .from("badge_tags")
      .update({ active: bool(f, "active") })
      .eq("id", str(f, "id")),
  );
}

export async function saveTeamMember(f: FormData) {
  await run(f, { admin: true }, async (db) => {
    const email = str(f, "email").toLowerCase();
    const role = str(f, "role") === "admin" ? "admin" : "team";
    const projectN = role === "team" && str(f, "projectN") ? num(f, "projectN") : null;
    if (!email.includes("@")) return "Enter an email address.";
    return db.from("team_members").upsert({ email, role, project_n: projectN, display_name: str(f, "name") || null });
  });
}

export async function removeTeamMember(f: FormData) {
  await run(f, { admin: true }, async (db, staff) => {
    if (str(f, "email") === staff.email) return "You can't remove yourself.";
    return db.from("team_members").delete().eq("email", str(f, "email"));
  });
}

export async function signOut() {
  const db = await supabaseServer();
  await db?.auth.signOut();
  redirect("/admin/login");
}

/** Sends queued journey postcards now (organisers only), instead of waiting for the evening run. */
export async function sendPostcardsNow(f: FormData) {
  const path = back(f);
  const staff = await getStaff();
  if (!staff) redirect("/admin/login");
  if (staff.role !== "admin") done(path, "Only organisers can do that.");
  const r = await sendPendingPostcards(100);
  if (!r.ready) done(path, `Postcards can't be sent yet. Missing on Vercel: ${r.missing.join(", ")}.`);
  if (r.error) done(path, `Sending failed: ${r.error}`);
  done(
    path,
    `Sent ${r.sent} postcard${r.sent === 1 ? "" : "s"}. ${r.waiting} waiting for a first badge, ${r.duplicates} duplicate address${r.duplicates === 1 ? "" : "es"} skipped.`,
  );
}

/**
 * Emails the sample postcard to the signed-in organiser, to see the real email in a real inbox. It only ever
 * goes to your own address, and it doesn't touch the visitors' queue.
 */
export async function sendTestPostcard(f: FormData) {
  const path = back(f);
  const staff = await getStaff();
  if (!staff) redirect("/admin/login");
  if (staff.role !== "admin") done(path, "Only organisers can do that.");
  const missing = senderMissing().filter((k) => k !== "SUPABASE_SERVICE_ROLE_KEY");
  if (missing.length) done(path, `Test postcard not sent. Missing on Vercel: ${missing.join(", ")}.`);
  const mail = buildPostcardEmail(await demoPostcard(), SITE_URL);
  const r = await sendBatch([{ to: staff.email, ...mail, subject: `[Test] ${mail.subject}` }]);
  done(
    path,
    r.ok ? `Test postcard sent to ${staff.email}. Check your inbox (and spam).` : `Sending failed: ${r.error}`,
  );
}

/**
 * Pin (or, with null, unpin) a project's room at a stop in the 360° footage. Called from the "Pin
 * rooms" page's street view, so it returns a message instead of redirecting.
 */
export async function pinRoom(n: number, pin: RoomPin | null): Promise<{ ok: boolean; msg: string }> {
  const staff = await getStaff();
  if (!staff) return { ok: false, msg: "Sign in again to pin rooms." };
  if (staff.role === "team" && n !== staff.projectN) return { ok: false, msg: "You can only pin your own project." };
  if (pin) {
    const p = pin;
    const walk = WALK_DATA.find((w) => w.id === p.walk);
    const nums = [pin.t, pin.x, pin.z, pin.heading, pin.floor];
    if (!walk || !nums.every(Number.isFinite) || !showsBuilding(walk, p.building))
      return { ok: false, msg: "That spot isn't in this building's footage. Walk to its floor and try again." };
    pin = {
      walk: walk.id,
      t: pin.t,
      x: pin.x,
      z: pin.z,
      heading: pin.heading,
      building: p.building,
      floor: Math.min(5, Math.max(0, Math.round(pin.floor))),
    };
  }
  if (staff.demo) return { ok: true, msg: "Demo mode: shown here, but not saved. Connect Supabase to save pins." };
  const db = await supabaseServer();
  if (!db) return { ok: false, msg: "Database unavailable." };
  const { error } = await db.from("projects").update({ room_pin: pin }).eq("n", n);
  if (error) return { ok: false, msg: `Not saved: ${error.message}` };
  updateTag(CATALOG_TAG);
  return { ok: true, msg: pin ? "Pinned. Visitors are guided to this door within a minute." : "Pin removed." };
}
