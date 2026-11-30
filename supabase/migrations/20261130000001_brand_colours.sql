-- Interpretations 2026 brand refresh: cluster tints move to the brand palette (yellow, and the
-- Interim / Intersections / Interlude accents). The seed inserts never overwrite rows, so databases
-- created before this change are updated here. Clusters an organiser has already recoloured in the
-- admin keep their colour.
update public.clusters as c set color = v.new_color
from (values
  ('eco', '#9be36b', '#278d73'),
  ('mem', '#ff9ccf', '#e52e82'),
  ('perf', '#ff8fa3', '#fbed21'),
  ('comm', '#ffc94a', '#ff8a3d'),
  ('sound', '#8fd3ff', '#3bc0ce'),
  ('hist', '#c9a7ff', '#9b7bff'),
  ('make', '#e8b48a', '#f7a8cb'),
  ('image', '#6be0e0', '#e6c328')
) as v(id, old_color, new_color)
where c.id = v.id and c.color = v.old_color;
