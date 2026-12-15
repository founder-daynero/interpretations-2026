-- Rooh reception is now the only entrance. The other gates stay on file (and in the admin), switched off,
-- so the map and "Where are you?" offer only Rooh, and old QR codes for those gates just ask on the map.
-- Also brings three projects in line with the organisers' exhibition spaces list. Safe to run more than once.

begin;

update public.gates set active = (id = 'rooh');

update public.projects set room = 'Wall outside the clay studio, or the ROOH–RANG bridge'
where n = 8;

-- "Computationally Yours" (Ujjwal Agarwal) on the list: prints in RAS 403, screenings in 402.
update public.projects set building_id = 'RAS', floor = 4, room = '403 (prints) and 402 (screenings)',
  room_confirmed = true, step_free = false
where n = 22;

update public.projects set room = 'Outside 003, in the space between RAS and RAQS'
where n = 29;

-- The Shape of Tomorrow is the class the organisers list as "Computationally Yours".
update public.projects set title = 'Computationally Yours', full_title = 'Computationally Yours (The Shape of Tomorrow)'
where n = 22;

commit;
