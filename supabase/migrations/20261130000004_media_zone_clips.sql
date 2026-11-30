-- Per-floor 360° takes for each media zone (Sidd's Insta360 footage, 30 Nov 2026).
-- clips is a list of {label, url, kind}; when it has entries the viewer shows a floor picker and
-- ignores pano_url. Edited in Admin → Campus and settings as one "Label | URL" line per floor.

alter table public.media_zones add column if not exists clips jsonb not null default '[]'::jsonb;

-- RAQS joins RAS and has its own set of floors.
insert into public.media_zones (id, name, building_id, why, pano_url, pano_kind, splat_url) values
  ('raqs-floors', 'RAQS floors', 'RAQS', 'RAQS joins RAS, and its floors look alike from the stairs.', null, null, null)
on conflict (id) do nothing;
