-- Optional phone per passenger, typed by the buyer at checkout next to each
-- companion's name (owner 2026-12-23). Never required.
alter table public.booking_travellers
  add column if not exists phone text;
