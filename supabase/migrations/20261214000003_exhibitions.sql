-- Interpretations 2026 is three shows: Interim (Year II & III), Intersections (FSP, BVOC, PGDP) and
-- Interlude (PG). The welcome flow asks which one the visitor came for and builds the route from that
-- show's projects. Every project so far is Interim, so that is the default.
alter table public.projects
  add column if not exists exhibition text not null default 'interim'
  check (exhibition in ('interim', 'intersections', 'interlude'));

create index if not exists projects_exhibition_idx on public.projects (exhibition);
