-- Where each Interim project is shown, from the organisers' "Interim project / exhibition spaces" sheet
-- (14 December 2026). Projects not on the sheet keep their rooms. Rooms set here are confirmed, so visitors
-- see the room, not just the building. Safe to run more than once.

update public.projects p set building_id = v.building_id, room = v.room, floor = v.floor,
  room_confirmed = true, step_free = v.step_free
from (values
  (1, 'RAQS', '003', 0, true),
  (2, 'RAQS', '003', 0, true),
  (3, 'RTA', 'Site-specific installations around the campus', 0, true),
  (4, 'ROOH', 'Mezzanine and staircase behind the clay studio', 0, true),
  (5, 'RAS', '504', 5, false),
  (6, 'RAS', '003 and the outside wall', 0, true),
  (7, 'RAS', '401, and four bamboo poles in the courtyard', 4, false),
  (8, 'ROOH', 'Wall outside the clay studio', 0, true),
  (9, 'RAQS', '402', 4, false),
  (10, 'RAQS', '1st floor landing, next to the EVS box', 1, false),
  (12, 'RAQS', 'Near 003', 0, true),
  (13, 'RAQS', '504', 5, false),
  (14, 'RAAH', '001', 0, true),
  (15, 'RAS', 'Dark room, and outside the ROOH clay studio', 0, true),
  (16, 'RTA', '002', 0, true),
  (17, 'RAQS', '4th floor wall', 4, false),
  (18, 'RAS', '501 to 503', 5, false),
  (19, 'RTA', 'Central courtyard, several installations', 0, true),
  (20, 'ROOH', 'Garden outside the ROOH foyer, and between RAAH and RIZQ', 0, true),
  (21, 'RTA', '003', 0, true),
  (23, 'RAQS', '003 (performance), with pieces in 403', 0, true),
  (24, 'RTA', 'Four screens around the campus', 0, true),
  (25, 'ROOH', 'Clay studio', 0, true),
  (26, 'RAS', 'Wall opposite the paint studio', 0, true),
  (27, 'RAS', '104', 1, false),
  (29, 'RAQS', 'Space between RAS and RAQS', 0, true),
  (30, 'RAQS', '101', 1, false),
  (31, 'RAQS', 'Courtyard by the library', 0, true),
  (32, 'RAQS', '506, screening room', 5, false),
  (33, 'ROOH', 'Courtyard entry wall, and a mural wall on RAQS 5th floor', 0, true),
  (35, 'RAQS', '001', 0, true)
) as v (n, building_id, room, floor, step_free)
where p.n = v.n;
