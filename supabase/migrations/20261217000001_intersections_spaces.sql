-- Intersections has no project list yet, so its visitors are guided to the two places it is shown:
-- the ground floors of RTA and RANG. Each row is a stop on the route, not a student project.

insert into public.projects (n, title, full_title, one_liner, building_id, room, floor, room_confirmed, step_free, exhibition) values
  (39, 'Intersections at RTA', 'Intersections, RTA ground floor', 'Intersections is on the ground floor of RTA.', 'RTA', '', 0, false, true, 'intersections'),
  (40, 'Intersections at RANG', 'Intersections, RANG ground floor', 'Intersections is on the ground floor of RANG.', 'RANG', '', 0, false, true, 'intersections')
on conflict (n) do update set title = excluded.title, full_title = excluded.full_title, one_liner = excluded.one_liner, exhibition = excluded.exhibition;
