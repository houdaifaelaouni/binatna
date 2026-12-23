-- A departure can keep its own boarding points when the trip's change
-- (owner 2026-12-23: the 26 Dec Village de Noël keeps Estació del Nord while
-- 9 Jan and every other trip move to Plaça de Catalunya + Mataró).
-- null = use the trip's meeting_point / map_url / pickup_points.
alter table public.tour_departures
  add column if not exists meeting_point text,
  add column if not exists map_url text,
  add column if not exists pickup_points jsonb;
