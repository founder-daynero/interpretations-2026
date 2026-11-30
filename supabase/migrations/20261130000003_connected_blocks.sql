-- ROOH and RAAH are one connected block (Block C) with the reception where they meet, and RAQS and
-- RAS are one connected block (Block B(a)), as Sidd described (30 Nov 2026). Moves ROOH and RAS so
-- each pair touches on the map, and puts the Rooh reception gate at the join. Safe to run twice.

update public.buildings set x = -11.28, w = 20.29 where id = 'ROOH';
update public.buildings set x = 12.32, z = -9.36 where id = 'RAS';
update public.gates set path = '[{"x":-1.15,"z":26},{"x":-1.15,"z":4.86}]'::jsonb where id = 'rooh';
