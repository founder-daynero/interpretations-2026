-- The 14 disciplines replace the first draft's 8 clusters (eco, mem, perf, comm, sound, hist, make, image).
-- The app only knows the 14, so on a database still holding the 8 just two (perf and sound) matched and
-- every project showed under those two. Safe to run more than once.

begin;

insert into public.clusters (id, name, official, blurb, color, sort) values
  ('interaction', 'Interaction design', 'HCI, embodied interaction, UX, participatory design', 'Work you step into, touch or talk to.', '#fbed21', 0),
  ('code', 'Creative technology', 'physical computing, creative coding, sensors, Arduino, electronics, kinetic, generative art, TouchDesigner', 'Sensors, circuits and code as materials.', '#fdf79b', 1),
  ('ai', 'AI and machine learning', 'artificial intelligence, ML, algorithms, data', 'Thinking with, and against, machines that learn.', '#0f1238', 2),
  ('sound', 'Sound design', 'audio, sonic art, field recording, listening, music', 'Recording, composing and listening.', '#3bc0ce', 3),
  ('fab', 'Fabrication and sculpture', '3D printing, laser cutting, woodwork, metalwork, model making, product', 'Built by hand and by machine.', '#278d73', 4),
  ('print', 'Illustration and printmaking', 'drawing, woodcut, screen print, murals, comics', 'Drawing, prints and murals.', '#f3a1c7', 5),
  ('film', 'Film, video and animation', 'filmmaking, documentary, motion, video installation, photography', 'Moving image in every form.', '#000000', 6),
  ('graphic', 'Graphic design and branding', 'typography, publication, editorial, identity, campaign, communication design', 'Type, layout, identity and publications.', '#e52e82', 7),
  ('space', 'Exhibition and spatial design', 'scenography, installation, spatial, event production, curation', 'Rooms, routes and how a show is built.', '#e6c328', 8),
  ('material', 'Textiles and material design', 'textile, natural dye, biomaterials, fashion, craft', 'Fabric, dye and living materials.', '#9eccc0', 9),
  ('perf', 'Performance and live art', 'theatre, performance art, clowning, live talk show, movement', 'Live work with an audience.', '#a7e3e9', 10),
  ('writing', 'Writing and journalism', 'non-fiction, creative writing, reportage, storytelling, interviews', 'Words, reporting and stories.', '#8c8c8c', 11),
  ('research', 'Design research', 'ethnography, field research, site-based inquiry, mapping, speculative design', 'Fieldwork, mapping and the questions behind a project.', '#9394a5', 12),
  ('archive', 'Archives and oral history', 'curation, community history, memory, heritage, museum', 'Collecting and curating people''s stories.', '#ffffff', 13)
on conflict (id) do update set name = excluded.name, official = excluded.official, blurb = excluded.blurb,
  color = excluded.color, sort = excluded.sort;

-- Each project's disciplines, from the sign-up book. Old cluster links go with the old clusters below.
delete from public.project_clusters where cluster_id not in ('interaction', 'code', 'ai', 'sound', 'fab', 'print', 'film', 'graphic', 'space', 'material', 'perf', 'writing', 'research', 'archive');
insert into public.project_clusters (project_n, cluster_id)
select v.n, v.cluster_id from (values
  (1, 'interaction'),
  (1, 'code'),
  (2, 'code'),
  (2, 'fab'),
  (3, 'fab'),
  (4, 'sound'),
  (4, 'research'),
  (5, 'interaction'),
  (5, 'perf'),
  (6, 'print'),
  (6, 'graphic'),
  (7, 'research'),
  (8, 'material'),
  (8, 'archive'),
  (9, 'interaction'),
  (9, 'ai'),
  (9, 'perf'),
  (10, 'print'),
  (10, 'research'),
  (11, 'space'),
  (12, 'film'),
  (12, 'perf'),
  (13, 'perf'),
  (13, 'archive'),
  (14, 'graphic'),
  (15, 'perf'),
  (16, 'archive'),
  (17, 'print'),
  (17, 'writing'),
  (18, 'research'),
  (19, 'archive'),
  (20, 'material'),
  (20, 'research'),
  (21, 'film'),
  (21, 'perf'),
  (22, 'code'),
  (22, 'ai'),
  (23, 'perf'),
  (24, 'film'),
  (25, 'writing'),
  (25, 'archive'),
  (26, 'film'),
  (26, 'space'),
  (27, 'graphic'),
  (27, 'writing'),
  (27, 'archive'),
  (28, 'space'),
  (29, 'interaction'),
  (29, 'ai'),
  (29, 'perf'),
  (30, 'sound'),
  (30, 'fab'),
  (31, 'writing'),
  (32, 'film'),
  (32, 'writing'),
  (33, 'research'),
  (34, 'graphic'),
  (35, 'interaction'),
  (35, 'sound'),
  (35, 'space')
) as v (n, cluster_id)
where exists (select 1 from public.projects where n = v.n)
on conflict do nothing;

-- Events tagged with old clusters take the disciplines of their project, or of the seed event.
update public.events e set clusters = coalesce(
  (select array_agg(pc.cluster_id order by pc.cluster_id) from public.project_clusters pc where pc.project_n = e.project_n),
  case e.title
    when 'Life Touching Life: live talk show' then array['perf', 'film']::text[]
    when 'Performing Pun: clown walk' then array['perf']::text[]
    when 'Cooking Memories: tasting' then array['research']::text[]
    when 'Imagine, a Sound: listening session' then array['sound']::text[]
    when 'Lonely Hearts Club meet-up' then array['perf', 'interaction']::text[]
  end,
  '{}'::text[])
where not (e.clusters <@ array['interaction', 'code', 'ai', 'sound', 'fab', 'print', 'film', 'graphic', 'space', 'material', 'perf', 'writing', 'research', 'archive']::text[]);

delete from public.clusters where id not in ('interaction', 'code', 'ai', 'sound', 'fab', 'print', 'film', 'graphic', 'space', 'material', 'perf', 'writing', 'research', 'archive');

commit;
