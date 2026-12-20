-- Trips with more than one boarding point (e.g. Barcelona + Mataró).
-- tours.pickup_points: one line per point, shown as a choice at checkout.
-- bookings.pickup_point: the line the customer chose; shown on the ticket,
-- the confirmation email and the passenger lists.
alter table public.tours
  add column if not exists pickup_points jsonb not null default '[]'::jsonb;
alter table public.bookings
  add column if not exists pickup_point text;
