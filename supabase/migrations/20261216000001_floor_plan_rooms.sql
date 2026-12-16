-- Rooms corrected from the organisers' floor plans (16 December 2026: ground, 1st, 4th and 5th floors).
-- Where the plans and the 14 December sheet disagree, the plans win. Only the projects that moved are
-- listed; the rest already match. Safe to run more than once.

update public.projects p set building_id = v.building_id, room = v.room, floor = v.floor,
  room_confirmed = true, step_free = v.step_free
from (values
  (3, 'RAAH', 'Courtyard, on the lawn beside RAAH', 0, true),
  (5, 'RAQS', '403, faculty room', 4, false),
  (6, 'RAS', '001, printing, publishing and book making', 0, true),
  (10, 'RAQS', '102, the cafe', 1, false),
  (13, 'RAS', '504', 5, false),
  (16, 'RTA', '003, community kitchen', 0, true),
  (17, 'RAS', 'Terrace', 4, false),
  (19, 'RAAH', 'Courtyard, beside RAAH', 0, true),
  (21, 'RTA', '002', 0, true),
  (24, 'RAAH', 'Exhibition and congregation space', 0, true),
  (25, 'ROOH', '003, clay and plaster workshop', 0, true),
  (29, 'RAS', 'Reception and exhibition space, where RAQS meets RAS', 0, true)
) as v (n, building_id, room, floor, step_free)
where p.n = v.n;
