-- Live events for 18 and 19 December 2026, from the organisers' "Performance Schedule" sheet
-- (SharePoint, read 17 December). It replaces every event before it, including the sample ones.
-- Each coloured half-hour on the sheet is one showing; a 45 to 90 minute piece over neighbouring
-- half-hours is one showing. Two 15-minute pieces sharing a half-hour start 15 minutes apart.
-- Each event links to its class's project and takes that project's journeys (clusters).
-- Run once in the Supabase SQL editor. Safe to run again: it clears and reloads the list.

begin;

delete from public.events;

insert into public.events (title, description, starts_at, duration_min, building_id, room, project_n, clusters)
select v.title, v.description, v.starts_at::timestamptz, v.duration_min, v.building_id, v.room,
  case when exists (select 1 from public.projects p where p.n = v.project_n) then v.project_n end,
  coalesce((select array_agg(pc.cluster_id order by pc.cluster_id) from public.project_clusters pc where pc.project_n = v.project_n), '{}')
from (values
  ('The Lonely Hearts Club IRL', 'Performance and game by the class of Anuja Ghosalkar. About 60 minutes.', '2026-12-18T11:30:00+05:30', 60, 'RAQS', 'Room 402', 9),
  ('AI/BI_DIY', 'Performance and interactive installation by the class of Shabari Rao and Anisha Pai. About 30 minutes.', '2026-12-18T12:00:00+05:30', 30, 'RAS', 'Ground floor foyer', 29),
  ('Oota ready egide!', 'Performance by the class of Geetha Sukumaran. About 30 minutes.', '2026-12-18T12:00:00+05:30', 30, 'RTA', 'Room 003', 16),
  ('Savitri ki Bahaduri: A Dance With Death', 'Performance by the class of Anand Vijayan. About 30 minutes.', '2026-12-18T12:00:00+05:30', 30, 'RAS', 'Room 504', 5),
  ('DOH!', 'Performance and game by the class of Gayatri Kodikal. About 60 minutes.', '2026-12-18T12:30:00+05:30', 60, 'RAS', 'Room 501', 18),
  ('Hanging by a Thread', 'Performance by Sanjana Anand, from Jeetin Rangher’s class. About 15 minutes.', '2026-12-18T12:30:00+05:30', 15, 'RTA', 'Room 002', 21),
  ('Writing People in Creative', 'Performance and game by the class of Tenzin Tsundue. About 20 minutes.', '2026-12-18T12:30:00+05:30', 20, 'RAQS', 'Ground floor foyer', 31),
  ('Yellow', 'Performance by Suhani Kashyap, from Jeetin Rangher’s class. About 15 minutes.', '2026-12-18T12:45:00+05:30', 15, 'RTA', 'Room 002', 21),
  ('After the Imprint', 'Performance by Pranav Athreya, from Dimple B Shah’s class. About 20 minutes.', '2026-12-18T13:00:00+05:30', 20, 'RAQS', 'Room 502', 15),
  ('Anonymity Exchange', 'Performance by Shailya Puri, from Jeetin Rangher’s class. About 15 minutes.', '2026-12-18T13:00:00+05:30', 15, 'RTA', 'Room 002', 21),
  ('Gudiya', 'Performance by Suhani Bachheti, from Jeetin Rangher’s class. About 15 minutes.', '2026-12-18T13:15:00+05:30', 15, 'RTA', 'Room 002', 21),
  ('A Journey into the Dark Night', 'Performance by Kasyap NR, from Dimple B Shah’s class. About 20 minutes.', '2026-12-18T13:30:00+05:30', 20, 'RAQS', 'Room 502', 15),
  ('Performing Poetry', 'Performance by the class of Khursheed Ahmad. About 30 minutes.', '2026-12-18T13:30:00+05:30', 30, 'RAQS', 'Room 003', 23),
  ('Savitri ki Bahaduri: A Dance With Death', 'Performance by the class of Anand Vijayan. About 30 minutes.', '2026-12-18T13:30:00+05:30', 30, 'RAS', 'Room 504', 5),
  ('AI/BI_DIY', 'Performance and interactive installation by the class of Shabari Rao and Anisha Pai. About 30 minutes.', '2026-12-18T14:00:00+05:30', 30, 'RAS', 'Ground floor foyer', 29),
  ('Films: Cymotha Exigu (preview) and Life Touching Life, Serpent Grove', 'Both films are screened, then a discussion with the filmmakers: Udayraj PJ, Prahlad Gopakumar and Dakota Gearhart.', '2026-12-18T14:00:00+05:30', 60, 'RAQS', 'Room 506', 32),
  ('The Lonely Hearts Club IRL', 'Performance and game by the class of Anuja Ghosalkar. About 60 minutes.', '2026-12-18T14:00:00+05:30', 60, 'RAQS', 'Room 402', 9),
  ('DIY Slime', 'Performance by the class of Jeetin Rangher. About 45 minutes.', '2026-12-18T14:30:00+05:30', 45, 'RTA', 'Room 002', 21),
  ('Savitri ki Bahaduri: A Dance With Death', 'Performance by the class of Anand Vijayan. About 30 minutes.', '2026-12-18T14:30:00+05:30', 30, 'RAS', 'Room 504', 5),
  ('Traces of Labour', 'Performance by RR Raaghav, from Dimple B Shah’s class. About 20 minutes.', '2026-12-18T14:30:00+05:30', 20, 'ROOH', 'Ground floor, outside the pottery studio', 15),
  ('Writing People in Creative', 'Performance and game by the class of Tenzin Tsundue. About 20 minutes.', '2026-12-18T14:30:00+05:30', 20, 'RAQS', 'Ground floor foyer', 31),
  ('An Illusion of a Memory', 'Performance by Gautami Anakkathil, from Dimple B Shah’s class. About 30 minutes.', '2026-12-18T15:00:00+05:30', 30, 'ROOH', 'Ground floor, outside the pottery studio', 15),
  ('DOH!', 'Performance and game by the class of Gayatri Kodikal. About 60 minutes.', '2026-12-18T15:00:00+05:30', 60, 'RAS', 'Room 501', 18),
  ('AI/BI_DIY', 'Performance and interactive installation by the class of Shabari Rao and Anisha Pai. About 30 minutes.', '2026-12-18T15:30:00+05:30', 30, 'RAS', 'Ground floor foyer', 29),
  ('Savitri ki Bahaduri: A Dance With Death', 'Performance by the class of Anand Vijayan. About 30 minutes.', '2026-12-18T15:30:00+05:30', 30, 'RAS', 'Room 504', 5),
  ('Films: Cymotha Exigu (world premiere) and Life Touching Life, Serpent Grove', 'Both films are screened, then a discussion with the filmmakers: Udayraj PJ, Prahlad Gopakumar and Dakota Gearhart.', '2026-12-19T10:30:00+05:30', 60, 'RAQS', 'Room 506', 32),
  ('DOH!', 'Performance and game by the class of Gayatri Kodikal. About 60 minutes.', '2026-12-19T11:00:00+05:30', 60, 'RAS', 'Room 501', 18),
  ('Performing Poetry', 'Performance by the class of Khursheed Ahmad. About 30 minutes.', '2026-12-19T11:00:00+05:30', 30, 'RAQS', 'Room 003', 23),
  ('The Lonely Hearts Club IRL', 'Performance and game by the class of Anuja Ghosalkar. About 60 minutes.', '2026-12-19T11:00:00+05:30', 60, 'RAQS', 'Room 402', 9),
  ('AI/BI_DIY', 'Performance and interactive installation by the class of Shabari Rao and Anisha Pai. About 30 minutes.', '2026-12-19T11:30:00+05:30', 30, 'RAS', 'Ground floor', 29),
  ('Negotiating Cartographies: A Ritual of Loss and Return', 'Performance by the class of Dimple B Shah. About 90 minutes.', '2026-12-19T11:30:00+05:30', 90, 'RTA', 'Pathway road near the garden', 15),
  ('Oota ready egide!', 'Performance by the class of Geetha Sukumaran. About 30 minutes.', '2026-12-19T11:30:00+05:30', 30, 'RTA', 'Room 003', 16),
  ('Savitri ki Bahaduri: A Dance With Death', 'Performance by the class of Anand Vijayan. About 30 minutes.', '2026-12-19T11:30:00+05:30', 30, 'RAS', 'Room 504', 5),
  ('Films: Cymotha Exigu (world premiere) and Life Touching Life, Serpent Grove', 'Both films are screened, then a discussion with the filmmakers: Udayraj PJ, Prahlad Gopakumar and Dakota Gearhart.', '2026-12-19T12:00:00+05:30', 60, 'RAQS', 'Room 506', 32),
  ('Laal Daag', 'Performance by Bhuvanjyot Sran, from Jeetin Rangher’s class. About 20 minutes.', '2026-12-19T12:00:00+05:30', 20, 'RTA', 'Room 002', 21),
  ('Performing Poetry', 'Performance by the class of Khursheed Ahmad. About 30 minutes.', '2026-12-19T12:00:00+05:30', 30, 'RAQS', 'Room 003', 23),
  ('Writing People in Creative', 'Performance and meditation by the class of Tenzin Tsundue. About 20 minutes.', '2026-12-19T12:00:00+05:30', 20, 'RAQS', 'Ground floor', 31),
  ('Gudiya', 'Performance by Suhani Bachheti, from Jeetin Rangher’s class. About 15 minutes.', '2026-12-19T12:30:00+05:30', 15, 'RTA', 'Room 002', 21),
  ('Savitri ki Bahaduri: A Dance With Death', 'Performance by the class of Anand Vijayan. About 30 minutes.', '2026-12-19T12:30:00+05:30', 30, 'RAS', 'Room 504', 5),
  ('AI/BI_DIY', 'Performance and interactive installation by the class of Shabari Rao and Anisha Pai. About 30 minutes.', '2026-12-19T13:00:00+05:30', 30, 'RAS', 'Ground floor', 29),
  ('The Lonely Hearts Club IRL', 'Performance and game by the class of Anuja Ghosalkar. About 60 minutes.', '2026-12-19T13:00:00+05:30', 60, 'RAQS', 'Room 402', 9),
  ('DIY Slime', 'Performance by the class of Jeetin Rangher. About 45 minutes.', '2026-12-19T13:30:00+05:30', 45, 'RTA', 'Room 002', 21),
  ('Films: Cymotha Exigu (world premiere) and Life Touching Life, Serpent Grove', 'Both films are screened, then a discussion with the filmmakers: Udayraj PJ, Prahlad Gopakumar and Dakota Gearhart.', '2026-12-19T13:30:00+05:30', 60, 'RAQS', 'Room 506', 32),
  ('Writing People in Creative', 'Performance and meditation by the class of Tenzin Tsundue. About 20 minutes.', '2026-12-19T13:30:00+05:30', 20, 'RAQS', 'Ground floor', 31),
  ('Savitri ki Bahaduri: A Dance With Death', 'Performance by the class of Anand Vijayan. About 30 minutes.', '2026-12-19T14:00:00+05:30', 30, 'RAS', 'Room 504', 5),
  ('AI/BI_DIY', 'Performance and interactive installation by the class of Shabari Rao and Anisha Pai. About 30 minutes.', '2026-12-19T14:30:00+05:30', 30, 'RAS', 'Ground floor', 29),
  ('DOH!', 'Performance and game by the class of Gayatri Kodikal. About 60 minutes.', '2026-12-19T14:30:00+05:30', 60, 'RAS', 'Room 501', 18),
  ('Films: Cymotha Exigu (world premiere) and Life Touching Life, Serpent Grove', 'Both films are screened, then a discussion with the filmmakers: Udayraj PJ, Prahlad Gopakumar and Dakota Gearhart.', '2026-12-19T15:00:00+05:30', 60, 'RAQS', 'Room 506', 32),
  ('Savitri ki Bahaduri: A Dance With Death', 'Performance by the class of Anand Vijayan. About 30 minutes.', '2026-12-19T15:00:00+05:30', 30, 'RAS', 'Room 504', 5)
) as v (title, description, starts_at, duration_min, building_id, room, project_n);

commit;

-- Check: 49 events, 25 on the 18th and 24 on the 19th.
select (starts_at at time zone 'Asia/Kolkata')::date as day, count(*) from public.events group by 1 order by 1;
