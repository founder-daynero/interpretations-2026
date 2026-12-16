-- Seven Interim projects back in the rooms the organisers' exhibition spaces list gives, where it and the
-- 16 December floor plans disagree (Sidd's call: the list wins). Safe to run more than once.

update public.projects p set building_id = v.building_id, room = v.room, floor = v.floor,
  room_confirmed = true, step_free = v.step_free
from (values
  (5, 'RAS', '504', 5, false),
  (6, 'RAS', '003, and the outside wall', 0, true),
  (10, 'RAQS', '1st floor landing, next to the EVS box', 1, false),
  (13, 'RAQS', '504', 5, false),
  (16, 'RTA', '002', 0, true),
  (17, 'RAQS', '4th floor wall', 4, false),
  (21, 'RTA', '003', 0, true)
) as v (n, building_id, room, floor, step_free)
where p.n = v.n;
