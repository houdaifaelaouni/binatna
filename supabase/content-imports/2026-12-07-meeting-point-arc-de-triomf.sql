-- 2026-12-07 owner: one meeting point for every trip, the one on the ticket:
-- Arc de Triomf, next to (outside) Estació del Nord, with the owner's Maps link.
begin;
update public.tours set
  meeting_point = 'Arc de Triomf, junto a la Estació del Nord (fuera de la estación, no dentro). Metro L1 Arc de Triomf.',
  map_url = 'https://maps.app.goo.gl/V7QCXqumeqdD4YBFA',
  updated_at = now()
where meeting_point is not null;

insert into public.content_translations (entity, entity_id, locale, field, value)
select 'tour', t.id, v.l, 'meeting_point', to_jsonb(v.txt)
from public.tours t
cross join (values
  ('en', 'Arc de Triomf, next to Estació del Nord (outside the station, not inside). Metro L1 Arc de Triomf.'),
  ('fr', 'Arc de Triomf, à côté de l''Estació del Nord (à l''extérieur de la gare, pas à l''intérieur). Métro L1 Arc de Triomf.'),
  ('ca', 'Arc de Triomf, al costat de l''Estació del Nord (fora de l''estació, no a dins). Metro L1 Arc de Triomf.'),
  ('it', 'Arc de Triomf, accanto all''Estació del Nord (fuori dalla stazione, non dentro). Metro L1 Arc de Triomf.')
) as v(l, txt)
where t.meeting_point is not null
on conflict (entity, entity_id, locale, field) do update set value = excluded.value;

update public.settings set value = to_jsonb('Arc de Triomf, junto a la Estació del Nord (fuera de la estación). Metro L1 Arc de Triomf.'::text)
where key = 'meeting_point';
commit;
