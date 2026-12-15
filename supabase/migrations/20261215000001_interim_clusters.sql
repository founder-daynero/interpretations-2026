-- The seven Interim clusters ("Choose Your Journey") replace the 14 disciplines (and, on an older
-- database, the first draft's 8 clusters). Projects are tagged from the sign-up book's cluster pages.
-- The app falls back to the seed's clusters until this runs. Safe to run more than once.

begin;

insert into public.clusters (id, name, official, blurb, color, sort) values
  ('climate', 'Climate & Ecology', 'Ecology, Climate & Multispecies Worlds; nature, El Niño, landscapes, trees, plants, multispecies', 'Landscapes, weather, trees and the creatures we share the city with.', '#278d73', 0),
  ('perf', 'Performance & Participation', 'Performance & Participation; theatre, live art, talk show, clowning, movement, interactive', 'Theatre, live art and work you step into.', '#fbed21', 1),
  ('memory', 'Memory & Identity', 'Memory, Identity & Care; archive, oral history, belonging, food, textile, care', 'Who we are, what we keep, and looking after each other.', '#e52e82', 2),
  ('sound', 'Sound & Machine', 'Sound & Machine; sensors, creative coding, TouchDesigner, kinetic, AI, audio, listening', 'Sensors, code, kinetic sculpture, AI and listening.', '#3bc0ce', 3),
  ('image', 'Manipulated Image Art', 'Manipulated Image Art; drawing, print, woodcut, film, animation, photography, illustration', 'Drawing, print, film and images that bend reality.', '#e6c328', 4),
  ('place', 'Critical Place-making', 'Community & Critical Place-making; neighbourhood, public space, city, urban, community, mapping', 'Neighbourhoods, public space and the people who make the city.', '#f3a1c7', 5),
  ('spec', 'Speculative Worlds', 'Histories, Language & Speculative Worlds; folklore, writing, puns, science fiction, futures', 'Histories, language, folklore and imagined futures.', '#0f1238', 6)
on conflict (id) do update set name = excluded.name, official = excluded.official, blurb = excluded.blurb,
  color = excluded.color, sort = excluded.sort;

-- Each project's clusters, from the sign-up book: its old tags are replaced, including ones that kept
-- their id (perf, sound) but now cover different projects.
delete from public.project_clusters where project_n in (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35)
  or cluster_id not in ('climate', 'perf', 'memory', 'sound', 'image', 'place', 'spec');
insert into public.project_clusters (project_n, cluster_id)
select v.n, v.cluster_id from (values
  (1, 'climate'),
  (1, 'sound'),
  (1, 'image'),
  (2, 'climate'),
  (2, 'sound'),
  (3, 'memory'),
  (3, 'spec'),
  (4, 'climate'),
  (4, 'image'),
  (4, 'place'),
  (5, 'perf'),
  (5, 'place'),
  (5, 'spec'),
  (6, 'climate'),
  (6, 'image'),
  (7, 'climate'),
  (7, 'place'),
  (8, 'perf'),
  (8, 'memory'),
  (8, 'image'),
  (8, 'place'),
  (9, 'perf'),
  (9, 'memory'),
  (9, 'spec'),
  (10, 'image'),
  (10, 'place'),
  (11, 'perf'),
  (11, 'image'),
  (11, 'place'),
  (12, 'climate'),
  (12, 'perf'),
  (12, 'image'),
  (13, 'perf'),
  (13, 'place'),
  (13, 'spec'),
  (14, 'image'),
  (15, 'climate'),
  (15, 'perf'),
  (15, 'memory'),
  (16, 'perf'),
  (16, 'memory'),
  (16, 'place'),
  (16, 'spec'),
  (17, 'image'),
  (17, 'spec'),
  (18, 'perf'),
  (18, 'image'),
  (18, 'spec'),
  (19, 'memory'),
  (19, 'place'),
  (19, 'spec'),
  (20, 'climate'),
  (20, 'image'),
  (21, 'perf'),
  (21, 'memory'),
  (21, 'spec'),
  (22, 'sound'),
  (22, 'spec'),
  (23, 'memory'),
  (23, 'spec'),
  (24, 'image'),
  (25, 'memory'),
  (25, 'image'),
  (25, 'place'),
  (25, 'spec'),
  (26, 'place'),
  (26, 'spec'),
  (27, 'memory'),
  (27, 'image'),
  (27, 'place'),
  (28, 'sound'),
  (28, 'image'),
  (28, 'place'),
  (29, 'perf'),
  (29, 'sound'),
  (29, 'place'),
  (30, 'sound'),
  (30, 'image'),
  (31, 'memory'),
  (31, 'place'),
  (31, 'spec'),
  (32, 'climate'),
  (32, 'memory'),
  (32, 'image'),
  (33, 'climate'),
  (33, 'memory'),
  (33, 'image'),
  (34, 'image'),
  (35, 'sound'),
  (35, 'place')
) as v (n, cluster_id)
where exists (select 1 from public.projects where n = v.n)
on conflict do nothing;

-- Events tagged with old clusters take the clusters of their project, or of the seed event.
update public.events e set clusters = coalesce(
  (select array_agg(pc.cluster_id order by pc.cluster_id) from public.project_clusters pc where pc.project_n = e.project_n),
  case e.title
    when 'Life Touching Life: live talk show' then array['perf', 'image']::text[]
    when 'Performing Pun: clown walk' then array['perf']::text[]
    when 'Cooking Memories: tasting' then array['memory', 'place']::text[]
    when 'Imagine, a Sound: listening session' then array['sound']::text[]
    when 'Lonely Hearts Club meet-up' then array['perf', 'memory']::text[]
  end,
  '{}'::text[])
where not (e.clusters <@ array['climate', 'perf', 'memory', 'sound', 'image', 'place', 'spec']::text[]);

delete from public.clusters where id not in ('climate', 'perf', 'memory', 'sound', 'image', 'place', 'spec');

commit;
