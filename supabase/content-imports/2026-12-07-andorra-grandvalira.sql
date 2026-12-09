-- 2026-12-07 owner: Andorra trip becomes Andorra la Vella + Grandvalira (Sun 27 Dec, 36 €).
begin;
update public.tours set
  title = 'Andorra la Vella + Grandvalira: nieve y shopping en un solo día',
  summary = 'Un día entre montaña nevada y el centro de Andorra.',
  seo_title = 'Andorra la Vella + Grandvalira: excursión desde Barcelona | Tripcelona',
  seo_description = 'Excursión de un día desde Barcelona: nieve en Grandvalira y shopping en Andorra la Vella. Domingo 27 de diciembre, 36 € por persona.',
  price_from_cents = 3600,
  duration_minutes = 780,
  meeting_point = 'Arc de Triomf, junto a la Estació del Nord (fuera de la estación, no dentro). Metro L1 Arc de Triomf.',
  map_url = 'https://maps.app.goo.gl/V7QCXqumeqdD4YBFA',
  updated_at = now()
where id = '05b2e54e-917c-4bed-8a33-13110a86e2cb';

insert into public.tour_departures (tour_id, starts_at, ends_at, capacity, price_cents, status, notes)
values ('05b2e54e-917c-4bed-8a33-13110a86e2cb',
        '2026-12-27 08:00'::timestamp at time zone 'Europe/Madrid',
        '2026-12-27 21:00'::timestamp at time zone 'Europe/Madrid',
        50, 3600, 'open', 'Andorra la Vella + Grandvalira (owner 2026-12-07). Plazas limitadas.')
on conflict (tour_id, starts_at) do update set price_cents = 3600, status = 'open', ends_at = excluded.ends_at;

update public.tour_itinerary i set time_label = v.t, title = v.ti, body = v.b, updated_at = now()
from (values
  ('c73547fd-4ff4-4bc7-b529-daa3e6fe0f2c'::uuid, '08:00', 'Salida desde Arc de Triomf (junto a la Estació del Nord)', 'Una parada de descanso en el trayecto.'),
  ('bce7394c-b2f0-415c-bbf9-b6dc5f503896'::uuid, null, 'Grandvalira (2 h)', 'Subimos a la montaña para disfrutar de la nieve. Fotos, paseo y ese paisaje blanco que solo se ve en invierno.'),
  ('1cb65fb6-cf71-4809-809c-0ea6c30204c8'::uuid, null, 'Andorra la Vella', 'Shopping a precios más bajos y paseo por el centro. Y no te pierdas el río Valira, el más famoso de Andorra, que cruza la ciudad entre montañas. Un rincón precioso para pasear y hacer fotos.'),
  ('a0d1e31f-c0fd-47ec-a544-8a123d963494'::uuid, '17:00', 'Vuelta desde Andorra', null),
  ('fa759b5f-307b-4be6-b6c9-07f24ecb20fd'::uuid, '21:00', 'Llegada aproximada a Barcelona', null)
) as v(id, t, ti, b)
where i.id = v.id;

insert into public.content_translations (entity, entity_id, locale, field, value)
select v.e, v.id::uuid, v.l, v.f, to_jsonb(v.txt) from (values
 ('tour','05b2e54e-917c-4bed-8a33-13110a86e2cb','en','title','Andorra la Vella + Grandvalira: snow and shopping in one day'),
 ('tour','05b2e54e-917c-4bed-8a33-13110a86e2cb','fr','title','Andorre-la-Vieille + Grandvalira : neige et shopping en une seule journée'),
 ('tour','05b2e54e-917c-4bed-8a33-13110a86e2cb','ca','title','Andorra la Vella + Grandvalira: neu i compres en un sol dia'),
 ('tour','05b2e54e-917c-4bed-8a33-13110a86e2cb','it','title','Andorra la Vella + Grandvalira: neve e shopping in un solo giorno'),
 ('tour','05b2e54e-917c-4bed-8a33-13110a86e2cb','en','summary','A day between snowy mountains and the centre of Andorra.'),
 ('tour','05b2e54e-917c-4bed-8a33-13110a86e2cb','fr','summary','Une journée entre montagne enneigée et centre d''Andorre.'),
 ('tour','05b2e54e-917c-4bed-8a33-13110a86e2cb','ca','summary','Un dia entre muntanya nevada i el centre d''Andorra.'),
 ('tour','05b2e54e-917c-4bed-8a33-13110a86e2cb','it','summary','Una giornata tra montagna innevata e il centro di Andorra.'),
 ('tour','05b2e54e-917c-4bed-8a33-13110a86e2cb','en','seo_title','Andorra la Vella + Grandvalira: day trip from Barcelona | Tripcelona'),
 ('tour','05b2e54e-917c-4bed-8a33-13110a86e2cb','fr','seo_title','Andorre-la-Vieille + Grandvalira : excursion depuis Barcelone | Tripcelona'),
 ('tour','05b2e54e-917c-4bed-8a33-13110a86e2cb','ca','seo_title','Andorra la Vella + Grandvalira: excursió des de Barcelona | Tripcelona'),
 ('tour','05b2e54e-917c-4bed-8a33-13110a86e2cb','it','seo_title','Andorra la Vella + Grandvalira: gita da Barcellona | Tripcelona'),
 ('tour','05b2e54e-917c-4bed-8a33-13110a86e2cb','en','seo_description','Day trip from Barcelona: snow in Grandvalira and shopping in Andorra la Vella. Sunday 27 December, €36 per person.'),
 ('tour','05b2e54e-917c-4bed-8a33-13110a86e2cb','fr','seo_description','Excursion d''une journée depuis Barcelone : neige à Grandvalira et shopping à Andorre-la-Vieille. Dimanche 27 décembre, 36 € par personne.'),
 ('tour','05b2e54e-917c-4bed-8a33-13110a86e2cb','ca','seo_description','Excursió d''un dia des de Barcelona: neu a Grandvalira i compres a Andorra la Vella. Diumenge 27 de desembre, 36 € per persona.'),
 ('tour','05b2e54e-917c-4bed-8a33-13110a86e2cb','it','seo_description','Gita di un giorno da Barcellona: neve a Grandvalira e shopping ad Andorra la Vella. Domenica 27 dicembre, 36 € a persona.'),
 ('tour','05b2e54e-917c-4bed-8a33-13110a86e2cb','en','meeting_point','Arc de Triomf, next to Estació del Nord (outside the station, not inside). Metro L1 Arc de Triomf.'),
 ('tour','05b2e54e-917c-4bed-8a33-13110a86e2cb','fr','meeting_point','Arc de Triomf, à côté de l''Estació del Nord (à l''extérieur de la gare, pas à l''intérieur). Métro L1 Arc de Triomf.'),
 ('tour','05b2e54e-917c-4bed-8a33-13110a86e2cb','ca','meeting_point','Arc de Triomf, al costat de l''Estació del Nord (fora de l''estació, no a dins). Metro L1 Arc de Triomf.'),
 ('tour','05b2e54e-917c-4bed-8a33-13110a86e2cb','it','meeting_point','Arc de Triomf, accanto all''Estació del Nord (fuori dalla stazione, non dentro). Metro L1 Arc de Triomf.'),
 -- itinerary 1
 ('tour_itinerary','c73547fd-4ff4-4bc7-b529-daa3e6fe0f2c','en','title','Departure from Arc de Triomf (next to Estació del Nord)'),
 ('tour_itinerary','c73547fd-4ff4-4bc7-b529-daa3e6fe0f2c','fr','title','Départ d''Arc de Triomf (à côté de l''Estació del Nord)'),
 ('tour_itinerary','c73547fd-4ff4-4bc7-b529-daa3e6fe0f2c','ca','title','Sortida des d''Arc de Triomf (al costat de l''Estació del Nord)'),
 ('tour_itinerary','c73547fd-4ff4-4bc7-b529-daa3e6fe0f2c','it','title','Partenza da Arc de Triomf (accanto all''Estació del Nord)'),
 ('tour_itinerary','c73547fd-4ff4-4bc7-b529-daa3e6fe0f2c','en','body','One rest stop on the way.'),
 ('tour_itinerary','c73547fd-4ff4-4bc7-b529-daa3e6fe0f2c','fr','body','Une pause sur le trajet.'),
 ('tour_itinerary','c73547fd-4ff4-4bc7-b529-daa3e6fe0f2c','ca','body','Una parada de descans durant el trajecte.'),
 ('tour_itinerary','c73547fd-4ff4-4bc7-b529-daa3e6fe0f2c','it','body','Una sosta di riposo durante il tragitto.'),
 -- itinerary 2
 ('tour_itinerary','bce7394c-b2f0-415c-bbf9-b6dc5f503896','en','title','Grandvalira (2 h)'),
 ('tour_itinerary','bce7394c-b2f0-415c-bbf9-b6dc5f503896','fr','title','Grandvalira (2 h)'),
 ('tour_itinerary','bce7394c-b2f0-415c-bbf9-b6dc5f503896','ca','title','Grandvalira (2 h)'),
 ('tour_itinerary','bce7394c-b2f0-415c-bbf9-b6dc5f503896','it','title','Grandvalira (2 h)'),
 ('tour_itinerary','bce7394c-b2f0-415c-bbf9-b6dc5f503896','en','body','We head up the mountain to enjoy the snow. Photos, a walk and that white landscape you only see in winter.'),
 ('tour_itinerary','bce7394c-b2f0-415c-bbf9-b6dc5f503896','fr','body','Nous montons en montagne pour profiter de la neige. Photos, balade et ce paysage blanc que l''on ne voit qu''en hiver.'),
 ('tour_itinerary','bce7394c-b2f0-415c-bbf9-b6dc5f503896','ca','body','Pugem a la muntanya per gaudir de la neu. Fotos, passeig i aquest paisatge blanc que només es veu a l''hivern.'),
 ('tour_itinerary','bce7394c-b2f0-415c-bbf9-b6dc5f503896','it','body','Saliamo in montagna per goderci la neve. Foto, una passeggiata e quel paesaggio bianco che si vede solo in inverno.'),
 -- itinerary 3
 ('tour_itinerary','1cb65fb6-cf71-4809-809c-0ea6c30204c8','en','title','Andorra la Vella'),
 ('tour_itinerary','1cb65fb6-cf71-4809-809c-0ea6c30204c8','fr','title','Andorre-la-Vieille'),
 ('tour_itinerary','1cb65fb6-cf71-4809-809c-0ea6c30204c8','ca','title','Andorra la Vella'),
 ('tour_itinerary','1cb65fb6-cf71-4809-809c-0ea6c30204c8','it','title','Andorra la Vella'),
 ('tour_itinerary','1cb65fb6-cf71-4809-809c-0ea6c30204c8','en','body','Shopping at lower prices and a walk around the centre. And don''t miss the Valira, Andorra''s most famous river, which runs through the city between the mountains. A lovely spot for a stroll and photos.'),
 ('tour_itinerary','1cb65fb6-cf71-4809-809c-0ea6c30204c8','fr','body','Shopping à prix plus bas et balade dans le centre. Et ne manquez pas la Valira, la rivière la plus célèbre d''Andorre, qui traverse la ville entre les montagnes. Un coin magnifique pour se promener et prendre des photos.'),
 ('tour_itinerary','1cb65fb6-cf71-4809-809c-0ea6c30204c8','ca','body','Compres a preus més baixos i passeig pel centre. I no et perdis el riu Valira, el més famós d''Andorra, que travessa la ciutat entre muntanyes. Un racó preciós per passejar i fer fotos.'),
 ('tour_itinerary','1cb65fb6-cf71-4809-809c-0ea6c30204c8','it','body','Shopping a prezzi più bassi e passeggiata in centro. E non perderti il fiume Valira, il più famoso di Andorra, che attraversa la città tra le montagne. Un angolo bellissimo per passeggiare e fare foto.'),
 -- itinerary 4
 ('tour_itinerary','a0d1e31f-c0fd-47ec-a544-8a123d963494','en','title','Return from Andorra'),
 ('tour_itinerary','a0d1e31f-c0fd-47ec-a544-8a123d963494','fr','title','Retour depuis l''Andorre'),
 ('tour_itinerary','a0d1e31f-c0fd-47ec-a544-8a123d963494','ca','title','Tornada des d''Andorra'),
 ('tour_itinerary','a0d1e31f-c0fd-47ec-a544-8a123d963494','it','title','Rientro da Andorra'),
 ('tour_itinerary','a0d1e31f-c0fd-47ec-a544-8a123d963494','en','body',''),
 ('tour_itinerary','a0d1e31f-c0fd-47ec-a544-8a123d963494','fr','body',''),
 ('tour_itinerary','a0d1e31f-c0fd-47ec-a544-8a123d963494','ca','body',''),
 ('tour_itinerary','a0d1e31f-c0fd-47ec-a544-8a123d963494','it','body',''),
 -- itinerary 5
 ('tour_itinerary','fa759b5f-307b-4be6-b6c9-07f24ecb20fd','en','title','Approximate arrival in Barcelona'),
 ('tour_itinerary','fa759b5f-307b-4be6-b6c9-07f24ecb20fd','fr','title','Arrivée approximative à Barcelone'),
 ('tour_itinerary','fa759b5f-307b-4be6-b6c9-07f24ecb20fd','ca','title','Arribada aproximada a Barcelona'),
 ('tour_itinerary','fa759b5f-307b-4be6-b6c9-07f24ecb20fd','it','title','Arrivo approssimativo a Barcellona'),
 ('tour_itinerary','fa759b5f-307b-4be6-b6c9-07f24ecb20fd','en','body',''),
 ('tour_itinerary','fa759b5f-307b-4be6-b6c9-07f24ecb20fd','fr','body',''),
 ('tour_itinerary','fa759b5f-307b-4be6-b6c9-07f24ecb20fd','ca','body',''),
 ('tour_itinerary','fa759b5f-307b-4be6-b6c9-07f24ecb20fd','it','body','')
) as v(e, id, l, f, txt)
on conflict (entity, entity_id, locale, field) do update set value = excluded.value, updated_at = now();
commit;
