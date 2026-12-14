-- Interim's seven journeys ("Choose your journey") replace the 14 disciplines. The organisers edited
-- them from the sign-up book's original clusters; colours, icons and the map work the same on the new set.
-- Every project's tags are a draft from the sign-up book and can be corrected in the team admin.
-- Safe to run more than once.

begin;

insert into public.clusters (id, name, official, blurb, color, sort) values
  ('climate', 'Climate & Ecology', 'ecology, environment, nature, weather, El Niño, botanical, trees, multispecies', 'Weather, land, plants and the more-than-human.', '#278d73', 0),
  ('perf', 'Performance & Participation', 'performance, theatre, live art, clowning, participatory, workshop, crew', 'Live work you watch, join or help make.', '#e52e82', 1),
  ('memory', 'Memory & Identity', 'memory, identity, oral history, archive, belonging, migration, community history', 'Who we are and what we carry with us.', '#e6c328', 2),
  ('sound', 'Sound & Machine', 'sound, listening, audio, sensors, kinetic, code, AI, algorithms, automata', 'Listening, circuits and machines that move or think.', '#3bc0ce', 3),
  ('image', 'Manipulated Image Art', 'film, video, animation, print, drawing, photography, graphic design, publication', 'Images printed, drawn, cut, filmed and remade.', '#fbed21', 4),
  ('place', 'Critical Place-making', 'public space, city, site, mapping, neighbourhood, urbanism, spatial design', 'Questioning the places we live in and pass through.', '#0f1238', 5),
  ('speculative', 'Speculative Worlds', 'speculative design, science fiction, futures, folklore, miniatures, rituals, generative', 'Other worlds, imagined futures and strange fictions.', '#4b1bd1', 6)
on conflict (id) do update set name = excluded.name, official = excluded.official, blurb = excluded.blurb,
  color = excluded.color, sort = excluded.sort;

-- The 35 Interim projects take their journeys from the seed; links to the old disciplines go.
delete from public.project_clusters
where cluster_id not in ('climate', 'perf', 'memory', 'sound', 'image', 'place', 'speculative') or project_n between 1 and 35;
insert into public.project_clusters (project_n, cluster_id)
select v.n, v.cluster_id from (values
  (1, 'climate'),
  (1, 'sound'),
  (2, 'climate'),
  (2, 'sound'),
  (3, 'sound'),
  (3, 'speculative'),
  (4, 'climate'),
  (4, 'place'),
  (5, 'perf'),
  (5, 'speculative'),
  (6, 'image'),
  (6, 'place'),
  (7, 'memory'),
  (7, 'place'),
  (8, 'perf'),
  (8, 'memory'),
  (9, 'perf'),
  (9, 'memory'),
  (10, 'climate'),
  (10, 'image'),
  (10, 'place'),
  (11, 'place'),
  (12, 'climate'),
  (12, 'perf'),
  (12, 'image'),
  (13, 'perf'),
  (13, 'place'),
  (14, 'memory'),
  (14, 'image'),
  (15, 'perf'),
  (15, 'memory'),
  (16, 'perf'),
  (16, 'memory'),
  (17, 'image'),
  (17, 'place'),
  (18, 'climate'),
  (18, 'speculative'),
  (19, 'memory'),
  (19, 'place'),
  (20, 'climate'),
  (21, 'perf'),
  (21, 'image'),
  (22, 'sound'),
  (22, 'speculative'),
  (23, 'perf'),
  (24, 'image'),
  (25, 'memory'),
  (26, 'image'),
  (26, 'place'),
  (27, 'memory'),
  (28, 'perf'),
  (29, 'perf'),
  (29, 'sound'),
  (30, 'memory'),
  (30, 'sound'),
  (31, 'memory'),
  (32, 'image'),
  (32, 'speculative'),
  (33, 'climate'),
  (33, 'place'),
  (34, 'image'),
  (35, 'perf'),
  (35, 'sound')
) as v (n, cluster_id)
where exists (select 1 from public.projects where n = v.n)
on conflict do nothing;

-- Events take the journeys of their project, or of the seed event.
update public.events e set clusters = coalesce(
  (select array_agg(pc.cluster_id order by pc.cluster_id) from public.project_clusters pc where pc.project_n = e.project_n),
  case e.title
    when 'Life Touching Life: live talk show' then array['perf', 'image']::text[]
    when 'Performing Pun: clown walk' then array['perf']::text[]
    when 'Cooking Memories: tasting' then array['memory']::text[]
    when 'Imagine, a Sound: listening session' then array['sound']::text[]
    when 'Lonely Hearts Club meet-up' then array['perf', 'memory']::text[]
  end,
  '{}'::text[])
where not (e.clusters <@ array['climate', 'perf', 'memory', 'sound', 'image', 'place', 'speculative']::text[]);

delete from public.clusters where id not in ('climate', 'perf', 'memory', 'sound', 'image', 'place', 'speculative');

commit;
