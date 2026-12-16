-- Owner plan, stage 7: pay a deposit online (Redsys) and the rest in cash on
-- the day. A departure with deposit_cents set charges that amount per person
-- online; the booking stores what was due online, so the rest is
-- total_cents - deposit_cents. Null keeps today's behaviour (pay in full).
alter table public.tour_departures
  add column if not exists deposit_cents integer
  check (deposit_cents is null or deposit_cents > 0);

alter table public.bookings
  add column if not exists deposit_cents integer
  check (deposit_cents is null or (deposit_cents > 0 and deposit_cents <= total_cents));

comment on column public.tour_departures.deposit_cents is
  'Deposit paid online per person, in cents. Null = full price online.';
comment on column public.bookings.deposit_cents is
  'Amount due online for this booking. Null = total_cents. The rest is paid in cash on the day.';
