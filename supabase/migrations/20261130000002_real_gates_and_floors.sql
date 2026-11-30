-- The real entrances and floors, from Sidd's campus map (30 Nov 2026).
--
-- Gates: Rooh reception (main entry), Rizq gate, Rang gate and the RTA–RAQS gate, each with its own
-- QR code at /g/<id>. The old guesses (main, north, west) are switched off rather than deleted, so
-- scans already logged against them are kept.

insert into public.gates (id, name, path, confirmed, active) values
  ('rooh', 'Rooh reception', '[{"x":-2.57,"z":26},{"x":-2.57,"z":4.86}]'::jsonb, true, true),
  ('rang', 'Rang gate', '[{"x":-41,"z":21},{"x":-42.5,"z":-2},{"x":-21.14,"z":-2},{"x":-17.14,"z":-0.57}]'::jsonb, true, true),
  ('rta-raqs', 'RTA–RAQS gate', '[{"x":-21,"z":-29},{"x":-18.57,"z":-24},{"x":-18.14,"z":-5.14},{"x":-15,"z":-2}]'::jsonb, true, true)
on conflict (id) do update set name = excluded.name, path = excluded.path, confirmed = true, active = true;

insert into public.gates (id, name, path, confirmed, active) values
  ('rizq', 'Rizq gate', '[{"x":38.5,"z":18},{"x":21.43,"z":3.43}]'::jsonb, true, true)
on conflict (id) do update set name = excluded.name, path = excluded.path, confirmed = true, active = true;

update public.gates set active = false where id in ('main', 'north', 'west');

-- Every SMI block has the ground floor plus floors 1 to 5 (rooms 501 to 509 are on the 5th).
update public.buildings set upper_floors = 5;
