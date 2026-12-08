-- 2026-12-08: extra cost paid on the day, shown next to the price on the tour page
-- (e.g. "Tren Cremallera no incluido: aprox. 30 €, se paga allí").
alter table public.tours add column if not exists price_note text;
