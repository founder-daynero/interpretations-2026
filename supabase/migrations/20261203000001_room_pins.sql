-- Room pins: where each project's door is in the 360° walk footage, set from the team dashboard's
-- "Pin rooms" page by standing at the door in street view. The route then ends at that exact stop,
-- facing the door, and the maps put the project's pin there instead of an even spread in the building.
--
-- {"walk": "ras-2", "t": 34.5, "x": 12.1, "z": -8.4, "heading": 1.57, "building": "RAS", "floor": 2}
--   walk     the walk video id (src/lib/streetview/walks.data.ts)
--   t        seconds into that video: the stop you stood at
--   x, z     that stop on the campus plan (plan units), so the maps don't need the walk data
--   heading  the way you faced, a plan bearing in radians (atan2 of dz, dx)
--   building, floor  where the footage is; if the project later moves, the app ignores the old pin
-- Safe to run twice.

alter table public.projects add column if not exists room_pin jsonb;

alter table public.projects drop constraint if exists projects_room_pin_shape;
alter table public.projects add constraint projects_room_pin_shape check (
  room_pin is null
  or (
    jsonb_typeof(room_pin) = 'object'
    and jsonb_typeof(room_pin -> 'walk') = 'string'
    and jsonb_typeof(room_pin -> 't') = 'number'
    and jsonb_typeof(room_pin -> 'x') = 'number'
    and jsonb_typeof(room_pin -> 'z') = 'number'
    and jsonb_typeof(room_pin -> 'heading') = 'number'
    and jsonb_typeof(room_pin -> 'building') = 'string'
    and jsonb_typeof(room_pin -> 'floor') = 'number'
  )
);
