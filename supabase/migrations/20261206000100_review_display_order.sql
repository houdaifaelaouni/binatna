-- Owner picks which Google reviews show first on the site and in what order
-- (1 = first). Reviews without a number keep showing after them as before.
alter table public.reviews add column if not exists display_order integer
  check (display_order is null or display_order between 1 and 999);
