-- Christmas campaign landing: Le Village de Noël de Le Barcarès -------------------
-- 1. The Saturday 12 December 2026 departure the ad page sells (10:00–22:00, 40 €).
-- 2. Plaza España as the meeting point for this trip, everywhere it is shown.
-- 3. The landing row, published, with its own design in
--    src/components/landings/designs/village-de-noel.tsx.
-- 4. The menu entry, appended once to the stored menu when the owner has edited it.
-- Safe to re-run: the departure, row and menu link are only added when missing.

begin;

insert into public.tour_departures (tour_id, starts_at, ends_at, capacity, price_cents, notes)
select id,
       ('2026-12-12 10:00'::timestamp at time zone 'Europe/Madrid'),
       ('2026-12-12 22:00'::timestamp at time zone 'Europe/Madrid'),
       50,
       4000,
       'Salida de la landing de Navidad (12 dic). Plazas: 50 (autocar estándar).'
from public.tours where slug = 'village-de-noel-le-barcares'
on conflict (tour_id, starts_at) do nothing;

update public.tours
set meeting_point = 'Plaza España, Barcelona'
where slug = 'village-de-noel-le-barcares';

insert into public.landing_pages (slug, title, brief, tour_id, status)
select 'village-de-noel',
       'Le Village de Noël de Le Barcarès desde Barcelona',
       'Landing de la campaña de Navidad: vende la salida del sábado 12 de diciembre de 2026 a 40 € con el diseño de components/landings/designs/village-de-noel.tsx.',
       id,
       'published'
from public.tours where slug = 'village-de-noel-le-barcares'
on conflict (slug) do update
  set title = excluded.title,
      brief = excluded.brief,
      tour_id = excluded.tour_id,
      status = excluded.status;

-- Menu: only when the owner has a stored menu; the site defaults already have
-- the entry for installs that never edited it.
update public.settings
set value = (value::jsonb) || jsonb_build_array(
      jsonb_build_object('label', 'Village de Noël', 'href', '/l/village-de-noel')
    )
where key = 'nav_primary'
  and jsonb_typeof(value::jsonb) = 'array'
  and not exists (
    select 1
    from jsonb_array_elements(value::jsonb) as item
    where item ->> 'href' = '/l/village-de-noel'
  );

commit;
