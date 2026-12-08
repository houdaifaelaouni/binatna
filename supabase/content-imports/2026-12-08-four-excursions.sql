-- 2026-12-08 owner: 4 excursions at 35 € (single price, 55 seats), Andorra untouched.
-- La Molina + Puigcerdà and Carcassonne are new; Núria and Alquézar keep their URLs.
-- Placeholder photos (existing site photos) until the owner sends 6 per trip.
begin;
insert into public.tours (id, title, subtitle, summary, seo_title, seo_description, price_from_cents, duration_minutes, difficulty, inclusions, exclusions, packing_list, meeting_point, map_url, description, price_note, slug, area, area_slug, status, published_at, highlights)
values ('c2e73a83-14b0-52f5-96a3-024c2486b565', 'Nieve en La Molina + Puigcerdà', 'Un día en la nieve del Pirineo y paseo por el lago de Puigcerdà, con autocar y guía desde Barcelona.', 'Un día en la nieve del Pirineo y paseo por el lago de Puigcerdà, con autocar y guía desde Barcelona.', 'Excursión a la nieve en La Molina desde Barcelona | Tripcelona', 'Excursión de un día desde Barcelona a la nieve de La Molina y al lago de Puigcerdà. Domingo 17 de enero de 2027, 35 € por persona, autocar y guía.', 3500, 720, 'Fácil', '["Autocar privado ida y vuelta desde Barcelona","Guía de Tripcelona todo el día","Asistencia durante el viaje"]'::jsonb, '["Comida","Telecabina","Alquiler de trineo o esquís","Forfait"]'::jsonb, '["Ropa de abrigo","Calzado impermeable","Guantes","Gafas de sol","Crema solar"]'::jsonb, 'Arc de Triomf, junto a la Estació del Nord (C/ d''Alí Bei 80, 08013 Barcelona), fuera de la estación. Metro L1 Arc de Triomf. Llega 15 minutos antes.', 'https://maps.app.goo.gl/V7QCXqumeqdD4YBFA', '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Pasamos el día en La Molina, una de las estaciones de esquí más antiguas del Pirineo catalán. No hace falta esquiar: es un día para pasear por la nieve, hacer fotos y tirarse en trineo."}]},{"type":"paragraph","content":[{"type":"text","text":"Por la tarde bajamos a Puigcerdà, capital de la Cerdanya, para pasear junto a su lago y por las calles del casco antiguo antes de volver a Barcelona."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Bueno saber"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Si no hay nieve, te avisamos con antelación y te ofrecemos cambio de fecha o devolución."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"La comida, la telecabina, el alquiler de trineo o esquís y el forfait no están incluidos."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Lleva ropa de abrigo, calzado impermeable, guantes, gafas de sol y crema solar."}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"La ruta"}]},{"type":"routeMap","attrs":{"title":"La Molina → Puigcerdà","points":[{"lat":42.3366,"lng":1.9405,"name":"La Molina"},{"lat":42.4342,"lng":1.9265,"name":"Puigcerdà"}]}}]}'::jsonb, null, 'nieve-la-molina-puigcerda', 'La Cerdanya', 'cerdanya', 'published', now(), '[]'::jsonb)
on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, summary = excluded.summary, seo_title = excluded.seo_title, seo_description = excluded.seo_description, price_from_cents = excluded.price_from_cents, duration_minutes = excluded.duration_minutes, difficulty = excluded.difficulty, inclusions = excluded.inclusions, exclusions = excluded.exclusions, packing_list = excluded.packing_list, meeting_point = excluded.meeting_point, map_url = excluded.map_url, description = excluded.description, price_note = excluded.price_note, slug = excluded.slug, area = excluded.area, area_slug = excluded.area_slug, status = excluded.status, highlights = excluded.highlights, updated_at = now();
insert into public.tour_departures (tour_id, starts_at, ends_at, capacity, price_cents, status, notes)
values ('c2e73a83-14b0-52f5-96a3-024c2486b565', '2027-01-17 08:00'::timestamp at time zone 'Europe/Madrid', '2027-01-17 20:00'::timestamp at time zone 'Europe/Madrid', 55, 3500, 'open', 'Owner 2026-12-08: 35 € precio único, 55 plazas.')
on conflict (tour_id, starts_at) do update set ends_at = excluded.ends_at, capacity = 55, price_cents = 3500, status = 'open', updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('31172780-7ece-5f7a-ae8b-26e699a51e8b', 'c2e73a83-14b0-52f5-96a3-024c2486b565', 1, '08:00', 'Salida desde Arc de Triomf (junto a la Estació del Nord)', 'Llega 15 minutos antes.')
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('b9bc8502-fd31-5215-8d3a-6a05f75b3b9b', 'c2e73a83-14b0-52f5-96a3-024c2486b565', 2, '10:15', 'Llegada a La Molina', 'Tiempo libre en la nieve: paseo, fotos y trineo.')
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('3fae4eba-ca46-5e85-a0b5-64a0108b8c05', 'c2e73a83-14b0-52f5-96a3-024c2486b565', 3, '14:30', 'Salida hacia Puigcerdà', null)
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('105319a2-507f-5c4c-b055-f5b786e90304', 'c2e73a83-14b0-52f5-96a3-024c2486b565', 4, '15:00', 'Puigcerdà: lago y casco antiguo', 'Paseo por el lago y las calles del centro.')
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('ff42a25e-e2a1-5c79-8fa6-e4b0e978f4cb', 'c2e73a83-14b0-52f5-96a3-024c2486b565', 5, '17:30', 'Regreso a Barcelona', null)
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('71452522-0e46-5d75-a9f1-c1c36a575c02', 'c2e73a83-14b0-52f5-96a3-024c2486b565', 6, '20:00', 'Llegada aproximada a Barcelona', null)
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_faqs (id, tour_id, sort_order, question, answer) values ('0c26987c-a54a-5d7d-8b06-3c48acba8a8a', 'c2e73a83-14b0-52f5-96a3-024c2486b565', 1, '¿Necesito saber esquiar?', 'No, es un día para disfrutar de la nieve.')
on conflict (id) do update set sort_order = excluded.sort_order, question = excluded.question, answer = excluded.answer, updated_at = now();
insert into public.tour_faqs (id, tour_id, sort_order, question, answer) values ('9e649df7-6910-50a8-9130-63dd8d22f345', 'c2e73a83-14b0-52f5-96a3-024c2486b565', 2, '¿Y si no hay nieve?', 'Te avisamos con antelación y te ofrecemos cambio de fecha o devolución.')
on conflict (id) do update set sort_order = excluded.sort_order, question = excluded.question, answer = excluded.answer, updated_at = now();
insert into public.tour_faqs (id, tour_id, sort_order, question, answer) values ('8ed35d7d-3e4c-507c-8920-7cb4eb0f28d8', 'c2e73a83-14b0-52f5-96a3-024c2486b565', 3, '¿Dónde como?', 'En La Molina o Puigcerdà hay restaurantes; también puedes llevar tu comida.')
on conflict (id) do update set sort_order = excluded.sort_order, question = excluded.question, answer = excluded.answer, updated_at = now();
insert into public.media (id, bucket, path, alt, width, height, mime, source_url) values ('4f4df064-23c7-5460-8976-7a24800fb8e6', 'media', 'placeholder/nieve-la-molina-puigcerda/ripolles-3989190.jpg', 'Panorámica del Pirineo catalán nevado', 1920, 1315, 'image/jpeg', '/photos/ripolles/3989190.jpg')
on conflict (id) do nothing;
insert into public.tour_images (id, tour_id, media_id, storage_path, alt, sort_order) values ('d0a9bf09-e870-57e1-a3b0-2b12871d80ee', 'c2e73a83-14b0-52f5-96a3-024c2486b565', '4f4df064-23c7-5460-8976-7a24800fb8e6', 'placeholder/nieve-la-molina-puigcerda/ripolles-3989190.jpg', 'Panorámica del Pirineo catalán nevado', 0)
on conflict (id) do nothing;
insert into public.media (id, bucket, path, alt, width, height, mime, source_url) values ('289a52bf-29a8-59f3-898b-daad62d0abfc', 'media', 'placeholder/nieve-la-molina-puigcerda/pallars-40337431.jpg', 'Picos nevados del Pirineo en invierno', 1920, 1121, 'image/jpeg', '/photos/pallars/40337431.jpg')
on conflict (id) do nothing;
insert into public.tour_images (id, tour_id, media_id, storage_path, alt, sort_order) values ('4cf33159-9d55-517a-be37-c02928ec30de', 'c2e73a83-14b0-52f5-96a3-024c2486b565', '289a52bf-29a8-59f3-898b-daad62d0abfc', 'placeholder/nieve-la-molina-puigcerda/pallars-40337431.jpg', 'Picos nevados del Pirineo en invierno', 1)
on conflict (id) do nothing;
insert into public.media (id, bucket, path, alt, width, height, mime, source_url) values ('50f7610a-814b-59ae-b36b-4c599ec2181d', 'media', 'placeholder/nieve-la-molina-puigcerda/pallars-59989992.jpg', 'Montañas del Pirineo entre pinos', 1920, 1280, 'image/jpeg', '/photos/pallars/59989992.jpg')
on conflict (id) do nothing;
insert into public.tour_images (id, tour_id, media_id, storage_path, alt, sort_order) values ('5f551d0f-f4fa-5f56-a0c7-91e803e6f11a', 'c2e73a83-14b0-52f5-96a3-024c2486b565', '50f7610a-814b-59ae-b36b-4c599ec2181d', 'placeholder/nieve-la-molina-puigcerda/pallars-59989992.jpg', 'Montañas del Pirineo entre pinos', 2)
on conflict (id) do nothing;
insert into public.media (id, bucket, path, alt, width, height, mime, source_url) values ('46c426bb-1d1e-5ea5-baf1-5c10d5fffa59', 'media', 'placeholder/nieve-la-molina-puigcerda/pallars-93382441.jpg', 'Picos y bosques del Pirineo', 1920, 1280, 'image/jpeg', '/photos/pallars/93382441.jpg')
on conflict (id) do nothing;
insert into public.tour_images (id, tour_id, media_id, storage_path, alt, sort_order) values ('9d6c034a-b6f0-5bb0-bc72-70ebec7eb138', 'c2e73a83-14b0-52f5-96a3-024c2486b565', '46c426bb-1d1e-5ea5-baf1-5c10d5fffa59', 'placeholder/nieve-la-molina-puigcerda/pallars-93382441.jpg', 'Picos y bosques del Pirineo', 3)
on conflict (id) do nothing;
insert into public.media (id, bucket, path, alt, width, height, mime, source_url) values ('fb5eda26-5ce4-5d52-90ee-a06ce2dad2ec', 'media', 'placeholder/nieve-la-molina-puigcerda/ripolles-104851209.jpg', 'Prados de montaña del Pirineo', 1920, 1080, 'image/jpeg', '/photos/ripolles/104851209.jpg')
on conflict (id) do nothing;
insert into public.tour_images (id, tour_id, media_id, storage_path, alt, sort_order) values ('507c0830-4629-57b5-8272-10d7204e4e47', 'c2e73a83-14b0-52f5-96a3-024c2486b565', 'fb5eda26-5ce4-5d52-90ee-a06ce2dad2ec', 'placeholder/nieve-la-molina-puigcerda/ripolles-104851209.jpg', 'Prados de montaña del Pirineo', 4)
on conflict (id) do nothing;
insert into public.media (id, bucket, path, alt, width, height, mime, source_url) values ('cb9fa796-e3a0-57d8-a652-f7efd6b1227e', 'media', 'placeholder/nieve-la-molina-puigcerda/pallars-2761930.jpg', 'Lago de montaña en el Pirineo', 1920, 1277, 'image/jpeg', '/photos/pallars/2761930.jpg')
on conflict (id) do nothing;
insert into public.tour_images (id, tour_id, media_id, storage_path, alt, sort_order) values ('f269553a-d31e-5b4a-82b5-e32566c58520', 'c2e73a83-14b0-52f5-96a3-024c2486b565', 'cb9fa796-e3a0-57d8-a652-f7efd6b1227e', 'placeholder/nieve-la-molina-puigcerda/pallars-2761930.jpg', 'Lago de montaña en el Pirineo', 5)
on conflict (id) do nothing;
insert into public.tours (id, title, subtitle, summary, seo_title, seo_description, price_from_cents, duration_minutes, difficulty, inclusions, exclusions, packing_list, meeting_point, map_url, description, price_note, slug, area, area_slug, status, published_at, highlights)
values ('28f1342a-81a9-5164-b459-e030a7701332', 'Carcassonne, la ciudad medieval', 'Recorre la Cité medieval de Carcassonne en un día, con autocar y guía desde Barcelona.', 'Recorre la Cité medieval de Carcassonne en un día, con autocar y guía desde Barcelona.', 'Excursión a Carcassonne desde Barcelona | Tripcelona', 'Excursión de un día desde Barcelona a la Cité medieval de Carcassonne, con paseo guiado. Domingo 14 de febrero de 2027 (San Valentín), 35 € por persona.', 3500, 780, 'Fácil', '["Autocar privado ida y vuelta desde Barcelona","Guía de Tripcelona todo el día","Asistencia durante el viaje"]'::jsonb, '["Comida","Entrada al castillo (opcional)"]'::jsonb, '["DNI, pasaporte o NIE/TIE en vigor (obligatorio)","Calzado cómodo","Ropa de abrigo"]'::jsonb, 'Arc de Triomf, junto a la Estació del Nord (C/ d''Alí Bei 80, 08013 Barcelona), fuera de la estación. Metro L1 Arc de Triomf. Llega 15 minutos antes.', 'https://maps.app.goo.gl/V7QCXqumeqdD4YBFA', '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Carcassonne guarda una de las ciudades medievales amuralladas más completas de Europa: la Cité, con su doble muralla, sus torres y su castillo condal sobre el río Aude."}]},{"type":"paragraph","content":[{"type":"text","text":"Llegamos a media mañana, la recorremos con nuestro guía y después tienes la tarde libre para comer, perderte por sus calles y tiendas o visitar el castillo por tu cuenta."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Bueno saber"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Viajamos a Francia: lleva tu DNI, pasaporte o NIE/TIE en vigor (obligatorio)."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"La comida y la entrada al castillo (opcional) no están incluidas."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Lleva calzado cómodo y ropa de abrigo."}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"La ruta"}]},{"type":"routeMap","attrs":{"title":"Barcelona → Carcassonne","points":[{"lat":41.3911,"lng":2.1806,"name":"Barcelona (Arc de Triomf)"},{"lat":43.2063,"lng":2.3643,"name":"Carcassonne"}]}}]}'::jsonb, null, 'carcassonne-ciudad-medieval', 'Carcassonne (Francia)', 'carcassonne', 'published', now(), '[]'::jsonb)
on conflict (id) do update set title = excluded.title, subtitle = excluded.subtitle, summary = excluded.summary, seo_title = excluded.seo_title, seo_description = excluded.seo_description, price_from_cents = excluded.price_from_cents, duration_minutes = excluded.duration_minutes, difficulty = excluded.difficulty, inclusions = excluded.inclusions, exclusions = excluded.exclusions, packing_list = excluded.packing_list, meeting_point = excluded.meeting_point, map_url = excluded.map_url, description = excluded.description, price_note = excluded.price_note, slug = excluded.slug, area = excluded.area, area_slug = excluded.area_slug, status = excluded.status, highlights = excluded.highlights, updated_at = now();
insert into public.tour_departures (tour_id, starts_at, ends_at, capacity, price_cents, status, notes)
values ('28f1342a-81a9-5164-b459-e030a7701332', '2027-02-14 08:00'::timestamp at time zone 'Europe/Madrid', '2027-02-14 21:00'::timestamp at time zone 'Europe/Madrid', 55, 3500, 'open', 'Owner 2026-12-08: 35 € precio único, 55 plazas.')
on conflict (tour_id, starts_at) do update set ends_at = excluded.ends_at, capacity = 55, price_cents = 3500, status = 'open', updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('ce6ca8a6-a814-5b62-be90-0d160a55e2a7', '28f1342a-81a9-5164-b459-e030a7701332', 1, '08:00', 'Salida desde Arc de Triomf (junto a la Estació del Nord)', 'Llega 15 minutos antes.')
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('dc17713d-b50d-55e1-afdc-8c703a6895db', '28f1342a-81a9-5164-b459-e030a7701332', 2, '11:15', 'Llegada a Carcassonne', null)
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('1275c7ed-74f3-5ffd-b970-7e77986f1f5f', '28f1342a-81a9-5164-b459-e030a7701332', 3, '11:30', 'Paseo guiado por la Cité', 'Recorremos con nuestro guía la ciudad medieval y sus murallas.')
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('4dd367fb-6956-5e57-ad33-e509db201d5f', '28f1342a-81a9-5164-b459-e030a7701332', 4, '13:00', 'Tiempo libre', 'Comida, calles, tiendas y castillo (opcional).')
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('98d260b2-69ff-5174-b186-3ac5b8d3b3ef', '28f1342a-81a9-5164-b459-e030a7701332', 5, '17:30', 'Regreso a Barcelona', null)
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('95313aed-f347-5ff5-b7ce-39918a46b821', '28f1342a-81a9-5164-b459-e030a7701332', 6, '21:00', 'Llegada aproximada a Barcelona', null)
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_faqs (id, tour_id, sort_order, question, answer) values ('38a62d68-2f45-5139-8a4f-dba664da2468', '28f1342a-81a9-5164-b459-e030a7701332', 1, '¿Qué documento necesito?', 'DNI, pasaporte o NIE/TIE en vigor.')
on conflict (id) do update set sort_order = excluded.sort_order, question = excluded.question, answer = excluded.answer, updated_at = now();
insert into public.tour_faqs (id, tour_id, sort_order, question, answer) values ('703e1da6-0534-59b0-b75d-664883941986', '28f1342a-81a9-5164-b459-e030a7701332', 2, '¿La visita guiada está incluida?', 'Sí, el paseo por la Cité con nuestro guía.')
on conflict (id) do update set sort_order = excluded.sort_order, question = excluded.question, answer = excluded.answer, updated_at = now();
insert into public.tour_faqs (id, tour_id, sort_order, question, answer) values ('117bfafa-1eb0-59d6-b7b5-2211f670ba06', '28f1342a-81a9-5164-b459-e030a7701332', 3, '¿A qué hora volvemos?', 'Salida a las 17:30, llegada aprox. a las 21:00.')
on conflict (id) do update set sort_order = excluded.sort_order, question = excluded.question, answer = excluded.answer, updated_at = now();
insert into public.media (id, bucket, path, alt, width, height, mime, source_url) values ('59a1b35c-4049-58a9-83c7-747f2478a517', 'media', 'placeholder/carcassonne-ciudad-medieval/la-garrotxa-28135854.jpg', 'Casco histórico medieval visto desde el aire', 1920, 1262, 'image/jpeg', '/photos/la-garrotxa/28135854.jpg')
on conflict (id) do nothing;
insert into public.tour_images (id, tour_id, media_id, storage_path, alt, sort_order) values ('8f839607-9a20-5911-be53-4e094dc439c6', '28f1342a-81a9-5164-b459-e030a7701332', '59a1b35c-4049-58a9-83c7-747f2478a517', 'placeholder/carcassonne-ciudad-medieval/la-garrotxa-28135854.jpg', 'Casco histórico medieval visto desde el aire', 0)
on conflict (id) do nothing;
insert into public.media (id, bucket, path, alt, width, height, mime, source_url) values ('9e916e1d-9569-5a4a-ab7d-fda0bd8e51c8', 'media', 'placeholder/carcassonne-ciudad-medieval/la-garrotxa-89678993.jpg', 'Puente medieval de piedra sobre el río', 1920, 1080, 'image/jpeg', '/photos/la-garrotxa/89678993.jpg')
on conflict (id) do nothing;
insert into public.tour_images (id, tour_id, media_id, storage_path, alt, sort_order) values ('880bb36b-a464-5f8f-90ad-0457d2c0ef08', '28f1342a-81a9-5164-b459-e030a7701332', '9e916e1d-9569-5a4a-ab7d-fda0bd8e51c8', 'placeholder/carcassonne-ciudad-medieval/la-garrotxa-89678993.jpg', 'Puente medieval de piedra sobre el río', 1)
on conflict (id) do nothing;
insert into public.media (id, bucket, path, alt, width, height, mime, source_url) values ('965b4e45-f42c-5877-b669-75bb9ccb811c', 'media', 'placeholder/carcassonne-ciudad-medieval/osona-39588054.jpg', 'Calle empedrada de un pueblo medieval', 1920, 1309, 'image/jpeg', '/photos/osona/39588054.jpg')
on conflict (id) do nothing;
insert into public.tour_images (id, tour_id, media_id, storage_path, alt, sort_order) values ('7d695955-4691-5862-a81e-35d89b0eb934', '28f1342a-81a9-5164-b459-e030a7701332', '965b4e45-f42c-5877-b669-75bb9ccb811c', 'placeholder/carcassonne-ciudad-medieval/osona-39588054.jpg', 'Calle empedrada de un pueblo medieval', 2)
on conflict (id) do nothing;
insert into public.media (id, bucket, path, alt, width, height, mime, source_url) values ('685bb43d-21af-569e-ace9-b417b6e44a50', 'media', 'placeholder/carcassonne-ciudad-medieval/osona-27337858.jpg', 'Casas de piedra junto al río', 1920, 1279, 'image/jpeg', '/photos/osona/27337858.jpg')
on conflict (id) do nothing;
insert into public.tour_images (id, tour_id, media_id, storage_path, alt, sort_order) values ('4676ad6b-b503-50d0-b645-184b26a244ff', '28f1342a-81a9-5164-b459-e030a7701332', '685bb43d-21af-569e-ace9-b417b6e44a50', 'placeholder/carcassonne-ciudad-medieval/osona-27337858.jpg', 'Casas de piedra junto al río', 3)
on conflict (id) do nothing;
insert into public.media (id, bucket, path, alt, width, height, mime, source_url) values ('e2ad14e7-4adb-5f24-9563-6df103ee0070', 'media', 'placeholder/carcassonne-ciudad-medieval/huesca-139942259.jpg', 'Soportales en una plaza medieval', 1920, 1080, 'image/jpeg', '/photos/huesca/139942259.jpg')
on conflict (id) do nothing;
insert into public.tour_images (id, tour_id, media_id, storage_path, alt, sort_order) values ('70afef7d-85d1-57d7-956d-0c239b2cbc08', '28f1342a-81a9-5164-b459-e030a7701332', 'e2ad14e7-4adb-5f24-9563-6df103ee0070', 'placeholder/carcassonne-ciudad-medieval/huesca-139942259.jpg', 'Soportales en una plaza medieval', 4)
on conflict (id) do nothing;
insert into public.media (id, bucket, path, alt, width, height, mime, source_url) values ('e1f110d6-f1b1-5ea7-a3fd-b1e0b462f4c1', 'media', 'placeholder/carcassonne-ciudad-medieval/ripolles-153488900.jpg', 'Iglesia románica de piedra', 1920, 1440, 'image/jpeg', '/photos/ripolles/153488900.jpg')
on conflict (id) do nothing;
insert into public.tour_images (id, tour_id, media_id, storage_path, alt, sort_order) values ('c1555d37-fd1f-57d8-a4a9-58a8df0b8e60', '28f1342a-81a9-5164-b459-e030a7701332', 'e1f110d6-f1b1-5ea7-a3fd-b1e0b462f4c1', 'placeholder/carcassonne-ciudad-medieval/ripolles-153488900.jpg', 'Iglesia románica de piedra', 5)
on conflict (id) do nothing;
update public.tours set
  title = 'Queralbs + Vall de Núria',
  subtitle = 'Pueblo de piedra, tren Cremallera y la nieve de la Vall de Núria, con autocar y guía desde Barcelona.',
  summary = 'Pueblo de piedra, tren Cremallera y la nieve de la Vall de Núria, con autocar y guía desde Barcelona.',
  seo_title = 'Excursión a Vall de Núria y Queralbs desde Barcelona | Tripcelona',
  seo_description = 'Excursión de un día desde Barcelona a Queralbs y la Vall de Núria con autocar y guía. Domingo 7 de marzo de 2027, 35 € por persona (Cremallera aparte).',
  price_from_cents = 3500,
  duration_minutes = 690,
  difficulty = 'Fácil',
  inclusions = '["Autocar privado ida y vuelta desde Barcelona","Guía de Tripcelona todo el día","Asistencia durante el viaje"]'::jsonb,
  exclusions = '["Tren Cremallera Queralbs–Núria (aprox. 30 €, se paga allí; incluye el teleférico)","Comida"]'::jsonb,
  packing_list = '["Ropa de abrigo","Calzado de montaña","Guantes","Gafas de sol","Comida si quieres hacer picnic"]'::jsonb,
  meeting_point = 'Arc de Triomf, junto a la Estació del Nord (C/ d''Alí Bei 80, 08013 Barcelona), fuera de la estación. Metro L1 Arc de Triomf. Llega 15 minutos antes.',
  map_url = 'https://maps.app.goo.gl/V7QCXqumeqdD4YBFA',
  description = '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Empezamos en Queralbs, un pueblo de casas de piedra y tejados de pizarra a 1.220 metros, con la iglesia románica de Sant Jaume."}]},{"type":"paragraph","content":[{"type":"text","text":"Desde allí subimos todos juntos en el tren Cremallera a la Vall de Núria, a casi 2.000 metros: un valle al que no se llega en coche, con su santuario, su lago y, normalmente en marzo, nieve. Tienes tiempo libre para disfrutarlo antes de bajar."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Bueno saber"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"El tren Cremallera no está incluido: cuesta aprox. 30 € por persona, se paga allí e incluye el teleférico."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"La comida no está incluida; hay zonas de picnic si quieres llevar la tuya."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Lleva ropa de abrigo, calzado de montaña, guantes y gafas de sol."}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"La ruta"}]},{"type":"routeMap","attrs":{"title":"Queralbs → Vall de Núria","points":[{"lat":42.2706,"lng":2.1636,"name":"Queralbs"},{"lat":42.3973,"lng":2.1533,"name":"Santuario de Núria"}]}}]}'::jsonb,
  price_note = 'Tren Cremallera no incluido: aprox. 30 € por persona, se paga allí (incluye el teleférico). Subimos todos juntos.',
  updated_at = now()
where id = 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa';
insert into public.tour_departures (tour_id, starts_at, ends_at, capacity, price_cents, status, notes)
values ('fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa', '2027-03-07 08:00'::timestamp at time zone 'Europe/Madrid', '2027-03-07 19:30'::timestamp at time zone 'Europe/Madrid', 55, 3500, 'open', 'Owner 2026-12-08: 35 € precio único, 55 plazas.')
on conflict (tour_id, starts_at) do update set ends_at = excluded.ends_at, capacity = 55, price_cents = 3500, status = 'open', updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('2b748cd3-005f-4e7a-9ba7-b07599c26b67', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa', 1, '08:00', 'Salida desde Arc de Triomf (junto a la Estació del Nord)', 'Llega 15 minutos antes.')
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('d5242053-863f-4eb7-9bd5-6b8b1ce180ca', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa', 2, '10:00', 'Llegada a Queralbs', 'Paseo por el pueblo de piedra.')
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('32ab1186-cbbc-4a45-9cfe-a3837e7868a5', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa', 3, '11:00', 'Subida en Cremallera a Núria', 'Subimos todos juntos. Billete no incluido (aprox. 30 €, se paga allí).')
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('96806cee-0bda-4b55-ac0b-73fce05df063', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa', 4, '11:45', 'Tiempo libre en la Vall de Núria', 'Santuario, lago, nieve y teleférico.')
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('6bdc49fe-a01b-5e36-868e-04cf2abe6493', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa', 5, '16:30', 'Bajada en Cremallera', null)
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('c7e093c2-cc1d-51f8-98ed-dc73abaf4f9d', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa', 6, '17:15', 'Regreso a Barcelona', null)
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('39dd3621-4061-5263-b3af-67bc921bb88c', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa', 7, '19:30', 'Llegada aproximada a Barcelona', null)
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_faqs (id, tour_id, sort_order, question, answer) values ('31c0235a-45f4-5f77-ba77-6a2ff6901a96', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa', 1, '¿El Cremallera está incluido?', 'No, cuesta aprox. 30 € y se paga allí; subimos todos juntos.')
on conflict (id) do update set sort_order = excluded.sort_order, question = excluded.question, answer = excluded.answer, updated_at = now();
insert into public.tour_faqs (id, tour_id, sort_order, question, answer) values ('049ac456-7422-5462-8a8a-6c62d5fb018a', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa', 2, '¿Hay nieve en marzo?', 'Normalmente sí, en la Vall de Núria.')
on conflict (id) do update set sort_order = excluded.sort_order, question = excluded.question, answer = excluded.answer, updated_at = now();
insert into public.tour_faqs (id, tour_id, sort_order, question, answer) values ('c51556ba-29d9-5ca0-853f-fa7b3f3c7e02', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa', 3, '¿Puedo llevar comida?', 'Sí, hay zonas de picnic.')
on conflict (id) do update set sort_order = excluded.sort_order, question = excluded.question, answer = excluded.answer, updated_at = now();
update public.tours set
  title = 'Alquézar + Pasarelas del río Vero',
  subtitle = 'Pueblo medieval, pasarelas sobre el cañón del río Vero y baño en el río, con autocar y guía desde Barcelona.',
  summary = 'Pueblo medieval, pasarelas sobre el cañón del río Vero y baño en el río, con autocar y guía desde Barcelona.',
  seo_title = 'Excursión a Alquézar y las Pasarelas del río Vero desde Barcelona | Tripcelona',
  seo_description = 'Excursión de un día desde Barcelona a Alquézar y la ruta de las Pasarelas del río Vero, con autocar y guía. Domingo 16 de mayo de 2027, 35 € por persona.',
  price_from_cents = 3500,
  duration_minutes = 780,
  difficulty = 'Fácil',
  inclusions = '["Autocar privado ida y vuelta desde Barcelona","Guía de Tripcelona todo el día","Asistencia durante el viaje"]'::jsonb,
  exclusions = '["Entrada a las Pasarelas (5 € en efectivo el día del viaje)","Colegiata (opcional)","Comida"]'::jsonb,
  packing_list = '["Calzado cómodo","Agua","Gorra","Bañador y toalla"]'::jsonb,
  meeting_point = 'Arc de Triomf, junto a la Estació del Nord (C/ d''Alí Bei 80, 08013 Barcelona), fuera de la estación. Metro L1 Arc de Triomf. Llega 15 minutos antes.',
  map_url = 'https://maps.app.goo.gl/V7QCXqumeqdD4YBFA',
  description = '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Alquézar, uno de los pueblos más bonitos de España, se levanta sobre una roca en la Sierra de Guara (Huesca), coronado por su Colegiata y los restos de su castillo."}]},{"type":"paragraph","content":[{"type":"text","text":"Hacemos la ruta de las Pasarelas del río Vero: pasarelas y escaleras ancladas a las paredes del cañón, sobre aguas turquesa. Después tienes tiempo libre para comer, pasear por el pueblo o bañarte en el río."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Bueno saber"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"La entrada a las Pasarelas (5 €) se paga en efectivo el día del viaje."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"La ruta es fácil: unos 3 km con escaleras."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Lleva calzado cómodo, agua, gorra, bañador y toalla."}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"La ruta"}]},{"type":"routeMap","attrs":{"title":"Alquézar → Pasarelas del río Vero","points":[{"lat":42.1714,"lng":0.023,"name":"Alquézar"},{"lat":42.1683,"lng":0.0268,"name":"Pasarelas del río Vero"}]}}]}'::jsonb,
  price_note = 'Entrada a las Pasarelas no incluida: 5 € en efectivo, se paga allí el día del viaje.',
  updated_at = now()
where id = '201a36a8-fbee-4737-b092-2e0dd669ce90';
insert into public.tour_departures (tour_id, starts_at, ends_at, capacity, price_cents, status, notes)
values ('201a36a8-fbee-4737-b092-2e0dd669ce90', '2027-05-16 08:00'::timestamp at time zone 'Europe/Madrid', '2027-05-16 21:00'::timestamp at time zone 'Europe/Madrid', 55, 3500, 'open', 'Owner 2026-12-08: 35 € precio único, 55 plazas.')
on conflict (tour_id, starts_at) do update set ends_at = excluded.ends_at, capacity = 55, price_cents = 3500, status = 'open', updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('b47b7da3-5d6c-4924-9cbe-7a5aeaa85109', '201a36a8-fbee-4737-b092-2e0dd669ce90', 1, '08:00', 'Salida desde Arc de Triomf (junto a la Estació del Nord)', 'Llega 15 minutos antes.')
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('d73c134e-8e49-460f-a6f8-066b8757629f', '201a36a8-fbee-4737-b092-2e0dd669ce90', 2, '11:00', 'Llegada a Alquézar', null)
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('1b1ef506-2157-424b-8cee-6e5beb708ad9', '201a36a8-fbee-4737-b092-2e0dd669ce90', 3, '11:30', 'Ruta de las Pasarelas (unas 2 h)', 'Pasarelas sobre el cañón del río Vero, unos 3 km con escaleras. Entrada 5 € en efectivo, se paga allí.')
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('713f53cb-9f7b-47fc-8399-8c3bcb46e8a1', '201a36a8-fbee-4737-b092-2e0dd669ce90', 4, '13:30', 'Tiempo libre', 'Comida, paseo por el pueblo y baño en el río.')
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('9abd4dcf-1840-4b65-9711-71a71c900892', '201a36a8-fbee-4737-b092-2e0dd669ce90', 5, '17:45', 'Regreso a Barcelona', null)
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_itinerary (id, tour_id, sort_order, time_label, title, body) values ('8f7a1202-25bc-4357-8ea7-747c87641a97', '201a36a8-fbee-4737-b092-2e0dd669ce90', 6, '21:00', 'Llegada aproximada a Barcelona', null)
on conflict (id) do update set sort_order = excluded.sort_order, time_label = excluded.time_label, title = excluded.title, body = excluded.body, updated_at = now();
insert into public.tour_faqs (id, tour_id, sort_order, question, answer) values ('3f666c88-6dd5-5bd5-9283-298a42a8e47c', '201a36a8-fbee-4737-b092-2e0dd669ce90', 1, '¿La ruta es difícil?', 'No, es fácil, unos 3 km con escaleras.')
on conflict (id) do update set sort_order = excluded.sort_order, question = excluded.question, answer = excluded.answer, updated_at = now();
insert into public.tour_faqs (id, tour_id, sort_order, question, answer) values ('8ef159b0-8b9a-5e95-9ae2-5afdc012b972', '201a36a8-fbee-4737-b092-2e0dd669ce90', 2, '¿Se puede bañar?', 'Sí, quien quiera puede bañarse en el río.')
on conflict (id) do update set sort_order = excluded.sort_order, question = excluded.question, answer = excluded.answer, updated_at = now();
insert into public.tour_faqs (id, tour_id, sort_order, question, answer) values ('d9330770-b541-5143-b489-b064a0d82c15', '201a36a8-fbee-4737-b092-2e0dd669ce90', 3, '¿Cuánto cuesta la entrada?', '5 € en efectivo, se paga allí.')
on conflict (id) do update set sort_order = excluded.sort_order, question = excluded.question, answer = excluded.answer, updated_at = now();
insert into public.content_translations (entity, entity_id, locale, field, value) values
('tour_itinerary', '31172780-7ece-5f7a-ae8b-26e699a51e8b'::uuid, 'en', 'title', to_jsonb('Departure from Arc de Triomf (next to Estació del Nord)'::text)),
('tour_itinerary', '31172780-7ece-5f7a-ae8b-26e699a51e8b'::uuid, 'en', 'body', to_jsonb('Please arrive 15 minutes early.'::text)),
('tour_itinerary', '31172780-7ece-5f7a-ae8b-26e699a51e8b'::uuid, 'fr', 'title', to_jsonb('Départ d''Arc de Triomf (à côté de l''Estació del Nord)'::text)),
('tour_itinerary', '31172780-7ece-5f7a-ae8b-26e699a51e8b'::uuid, 'fr', 'body', to_jsonb('Arrivez 15 minutes avant.'::text)),
('tour_itinerary', '31172780-7ece-5f7a-ae8b-26e699a51e8b'::uuid, 'ca', 'title', to_jsonb('Sortida des d''Arc de Triomf (al costat de l''Estació del Nord)'::text)),
('tour_itinerary', '31172780-7ece-5f7a-ae8b-26e699a51e8b'::uuid, 'ca', 'body', to_jsonb('Arriba 15 minuts abans.'::text)),
('tour_itinerary', '31172780-7ece-5f7a-ae8b-26e699a51e8b'::uuid, 'it', 'title', to_jsonb('Partenza da Arc de Triomf (accanto all''Estació del Nord)'::text)),
('tour_itinerary', '31172780-7ece-5f7a-ae8b-26e699a51e8b'::uuid, 'it', 'body', to_jsonb('Arriva 15 minuti prima.'::text)),
('tour_itinerary', 'b9bc8502-fd31-5215-8d3a-6a05f75b3b9b'::uuid, 'en', 'title', to_jsonb('Arrival in La Molina'::text)),
('tour_itinerary', 'b9bc8502-fd31-5215-8d3a-6a05f75b3b9b'::uuid, 'en', 'body', to_jsonb('Free time in the snow: walk, photos and sledging.'::text)),
('tour_itinerary', 'b9bc8502-fd31-5215-8d3a-6a05f75b3b9b'::uuid, 'fr', 'title', to_jsonb('Arrivée à La Molina'::text)),
('tour_itinerary', 'b9bc8502-fd31-5215-8d3a-6a05f75b3b9b'::uuid, 'fr', 'body', to_jsonb('Temps libre dans la neige : balade, photos et luge.'::text)),
('tour_itinerary', 'b9bc8502-fd31-5215-8d3a-6a05f75b3b9b'::uuid, 'ca', 'title', to_jsonb('Arribada a La Molina'::text)),
('tour_itinerary', 'b9bc8502-fd31-5215-8d3a-6a05f75b3b9b'::uuid, 'ca', 'body', to_jsonb('Temps lliure a la neu: passeig, fotos i trineu.'::text)),
('tour_itinerary', 'b9bc8502-fd31-5215-8d3a-6a05f75b3b9b'::uuid, 'it', 'title', to_jsonb('Arrivo a La Molina'::text)),
('tour_itinerary', 'b9bc8502-fd31-5215-8d3a-6a05f75b3b9b'::uuid, 'it', 'body', to_jsonb('Tempo libero sulla neve: passeggiata, foto e slittino.'::text)),
('tour_itinerary', '3fae4eba-ca46-5e85-a0b5-64a0108b8c05'::uuid, 'en', 'title', to_jsonb('Departure for Puigcerdà'::text)),
('tour_itinerary', '3fae4eba-ca46-5e85-a0b5-64a0108b8c05'::uuid, 'en', 'body', to_jsonb(''::text)),
('tour_itinerary', '3fae4eba-ca46-5e85-a0b5-64a0108b8c05'::uuid, 'fr', 'title', to_jsonb('Départ vers Puigcerdà'::text)),
('tour_itinerary', '3fae4eba-ca46-5e85-a0b5-64a0108b8c05'::uuid, 'fr', 'body', to_jsonb(''::text)),
('tour_itinerary', '3fae4eba-ca46-5e85-a0b5-64a0108b8c05'::uuid, 'ca', 'title', to_jsonb('Sortida cap a Puigcerdà'::text)),
('tour_itinerary', '3fae4eba-ca46-5e85-a0b5-64a0108b8c05'::uuid, 'ca', 'body', to_jsonb(''::text)),
('tour_itinerary', '3fae4eba-ca46-5e85-a0b5-64a0108b8c05'::uuid, 'it', 'title', to_jsonb('Partenza per Puigcerdà'::text)),
('tour_itinerary', '3fae4eba-ca46-5e85-a0b5-64a0108b8c05'::uuid, 'it', 'body', to_jsonb(''::text)),
('tour_itinerary', '105319a2-507f-5c4c-b055-f5b786e90304'::uuid, 'en', 'title', to_jsonb('Puigcerdà: lake and old town'::text)),
('tour_itinerary', '105319a2-507f-5c4c-b055-f5b786e90304'::uuid, 'en', 'body', to_jsonb('A stroll around the lake and the streets of the centre.'::text)),
('tour_itinerary', '105319a2-507f-5c4c-b055-f5b786e90304'::uuid, 'fr', 'title', to_jsonb('Puigcerdà : lac et vieille ville'::text)),
('tour_itinerary', '105319a2-507f-5c4c-b055-f5b786e90304'::uuid, 'fr', 'body', to_jsonb('Balade autour du lac et dans les rues du centre.'::text)),
('tour_itinerary', '105319a2-507f-5c4c-b055-f5b786e90304'::uuid, 'ca', 'title', to_jsonb('Puigcerdà: estany i nucli antic'::text)),
('tour_itinerary', '105319a2-507f-5c4c-b055-f5b786e90304'::uuid, 'ca', 'body', to_jsonb('Passeig per l''estany i els carrers del centre.'::text)),
('tour_itinerary', '105319a2-507f-5c4c-b055-f5b786e90304'::uuid, 'it', 'title', to_jsonb('Puigcerdà: lago e centro storico'::text)),
('tour_itinerary', '105319a2-507f-5c4c-b055-f5b786e90304'::uuid, 'it', 'body', to_jsonb('Passeggiata intorno al lago e per le vie del centro.'::text)),
('tour_itinerary', 'ff42a25e-e2a1-5c79-8fa6-e4b0e978f4cb'::uuid, 'en', 'title', to_jsonb('Return to Barcelona'::text)),
('tour_itinerary', 'ff42a25e-e2a1-5c79-8fa6-e4b0e978f4cb'::uuid, 'en', 'body', to_jsonb(''::text)),
('tour_itinerary', 'ff42a25e-e2a1-5c79-8fa6-e4b0e978f4cb'::uuid, 'fr', 'title', to_jsonb('Retour à Barcelone'::text)),
('tour_itinerary', 'ff42a25e-e2a1-5c79-8fa6-e4b0e978f4cb'::uuid, 'fr', 'body', to_jsonb(''::text)),
('tour_itinerary', 'ff42a25e-e2a1-5c79-8fa6-e4b0e978f4cb'::uuid, 'ca', 'title', to_jsonb('Tornada a Barcelona'::text)),
('tour_itinerary', 'ff42a25e-e2a1-5c79-8fa6-e4b0e978f4cb'::uuid, 'ca', 'body', to_jsonb(''::text)),
('tour_itinerary', 'ff42a25e-e2a1-5c79-8fa6-e4b0e978f4cb'::uuid, 'it', 'title', to_jsonb('Rientro a Barcellona'::text)),
('tour_itinerary', 'ff42a25e-e2a1-5c79-8fa6-e4b0e978f4cb'::uuid, 'it', 'body', to_jsonb(''::text)),
('tour_itinerary', '71452522-0e46-5d75-a9f1-c1c36a575c02'::uuid, 'en', 'title', to_jsonb('Approximate arrival in Barcelona'::text)),
('tour_itinerary', '71452522-0e46-5d75-a9f1-c1c36a575c02'::uuid, 'en', 'body', to_jsonb(''::text)),
('tour_itinerary', '71452522-0e46-5d75-a9f1-c1c36a575c02'::uuid, 'fr', 'title', to_jsonb('Arrivée approximative à Barcelone'::text)),
('tour_itinerary', '71452522-0e46-5d75-a9f1-c1c36a575c02'::uuid, 'fr', 'body', to_jsonb(''::text)),
('tour_itinerary', '71452522-0e46-5d75-a9f1-c1c36a575c02'::uuid, 'ca', 'title', to_jsonb('Arribada aproximada a Barcelona'::text)),
('tour_itinerary', '71452522-0e46-5d75-a9f1-c1c36a575c02'::uuid, 'ca', 'body', to_jsonb(''::text)),
('tour_itinerary', '71452522-0e46-5d75-a9f1-c1c36a575c02'::uuid, 'it', 'title', to_jsonb('Arrivo approssimativo a Barcellona'::text)),
('tour_itinerary', '71452522-0e46-5d75-a9f1-c1c36a575c02'::uuid, 'it', 'body', to_jsonb(''::text)),
('tour_faq', '0c26987c-a54a-5d7d-8b06-3c48acba8a8a'::uuid, 'en', 'question', to_jsonb('Do I need to know how to ski?'::text)),
('tour_faq', '0c26987c-a54a-5d7d-8b06-3c48acba8a8a'::uuid, 'en', 'answer', to_jsonb('No, it''s a day to enjoy the snow.'::text)),
('tour_faq', '0c26987c-a54a-5d7d-8b06-3c48acba8a8a'::uuid, 'fr', 'question', to_jsonb('Faut-il savoir skier ?'::text)),
('tour_faq', '0c26987c-a54a-5d7d-8b06-3c48acba8a8a'::uuid, 'fr', 'answer', to_jsonb('Non, c''est une journée pour profiter de la neige.'::text)),
('tour_faq', '0c26987c-a54a-5d7d-8b06-3c48acba8a8a'::uuid, 'ca', 'question', to_jsonb('Cal saber esquiar?'::text)),
('tour_faq', '0c26987c-a54a-5d7d-8b06-3c48acba8a8a'::uuid, 'ca', 'answer', to_jsonb('No, és un dia per gaudir de la neu.'::text)),
('tour_faq', '0c26987c-a54a-5d7d-8b06-3c48acba8a8a'::uuid, 'it', 'question', to_jsonb('Devo saper sciare?'::text)),
('tour_faq', '0c26987c-a54a-5d7d-8b06-3c48acba8a8a'::uuid, 'it', 'answer', to_jsonb('No, è una giornata per godersi la neve.'::text)),
('tour_faq', '9e649df7-6910-50a8-9130-63dd8d22f345'::uuid, 'en', 'question', to_jsonb('What if there is no snow?'::text)),
('tour_faq', '9e649df7-6910-50a8-9130-63dd8d22f345'::uuid, 'en', 'answer', to_jsonb('We let you know in advance and offer you a date change or a refund.'::text)),
('tour_faq', '9e649df7-6910-50a8-9130-63dd8d22f345'::uuid, 'fr', 'question', to_jsonb('Et s''il n''y a pas de neige ?'::text)),
('tour_faq', '9e649df7-6910-50a8-9130-63dd8d22f345'::uuid, 'fr', 'answer', to_jsonb('Nous vous prévenons à l''avance et vous proposons un changement de date ou un remboursement.'::text)),
('tour_faq', '9e649df7-6910-50a8-9130-63dd8d22f345'::uuid, 'ca', 'question', to_jsonb('I si no hi ha neu?'::text)),
('tour_faq', '9e649df7-6910-50a8-9130-63dd8d22f345'::uuid, 'ca', 'answer', to_jsonb('T''avisem amb antelació i t''oferim canvi de data o devolució.'::text)),
('tour_faq', '9e649df7-6910-50a8-9130-63dd8d22f345'::uuid, 'it', 'question', to_jsonb('E se non c''è neve?'::text)),
('tour_faq', '9e649df7-6910-50a8-9130-63dd8d22f345'::uuid, 'it', 'answer', to_jsonb('Ti avvisiamo in anticipo e ti offriamo un cambio di data o il rimborso.'::text)),
('tour_faq', '8ed35d7d-3e4c-507c-8920-7cb4eb0f28d8'::uuid, 'en', 'question', to_jsonb('Where do I eat?'::text)),
('tour_faq', '8ed35d7d-3e4c-507c-8920-7cb4eb0f28d8'::uuid, 'en', 'answer', to_jsonb('There are restaurants in La Molina and Puigcerdà; you can also bring your own food.'::text)),
('tour_faq', '8ed35d7d-3e4c-507c-8920-7cb4eb0f28d8'::uuid, 'fr', 'question', to_jsonb('Où manger ?'::text)),
('tour_faq', '8ed35d7d-3e4c-507c-8920-7cb4eb0f28d8'::uuid, 'fr', 'answer', to_jsonb('Il y a des restaurants à La Molina et à Puigcerdà ; vous pouvez aussi apporter votre repas.'::text)),
('tour_faq', '8ed35d7d-3e4c-507c-8920-7cb4eb0f28d8'::uuid, 'ca', 'question', to_jsonb('On menjo?'::text)),
('tour_faq', '8ed35d7d-3e4c-507c-8920-7cb4eb0f28d8'::uuid, 'ca', 'answer', to_jsonb('A La Molina o Puigcerdà hi ha restaurants; també pots portar el teu menjar.'::text)),
('tour_faq', '8ed35d7d-3e4c-507c-8920-7cb4eb0f28d8'::uuid, 'it', 'question', to_jsonb('Dove mangio?'::text)),
('tour_faq', '8ed35d7d-3e4c-507c-8920-7cb4eb0f28d8'::uuid, 'it', 'answer', to_jsonb('A La Molina e a Puigcerdà ci sono ristoranti; puoi anche portare il tuo pranzo.'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'en', 'title', to_jsonb('Snow in La Molina + Puigcerdà'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'en', 'summary', to_jsonb('A day in the Pyrenees snow and a stroll around Puigcerdà lake, with coach and guide from Barcelona.'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'en', 'seo_title', to_jsonb('Snow day trip to La Molina from Barcelona | Tripcelona'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'en', 'seo_description', to_jsonb('Day trip from Barcelona to the snow in La Molina and Puigcerdà lake. Sunday 17 January 2027, €35 per person, coach and guide.'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'en', 'meeting_point', to_jsonb('Arc de Triomf, next to Estació del Nord (C/ d''Alí Bei 80, 08013 Barcelona), outside the station. Metro L1 Arc de Triomf. Please arrive 15 minutes early.'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'en', 'difficulty', to_jsonb('Easy'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'en', 'inclusions', '["Private coach return trip from Barcelona","Tripcelona guide all day","Assistance throughout the trip"]'::jsonb),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'en', 'exclusions', '["Food","Cable car","Sledge or ski rental","Ski pass"]'::jsonb),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'en', 'packing_list', '["Warm clothes","Waterproof shoes","Gloves","Sunglasses","Sunscreen"]'::jsonb),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'en', 'description', '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"We spend the day in La Molina, one of the oldest ski resorts in the Catalan Pyrenees. You don''t need to ski: it''s a day to walk in the snow, take photos and go sledging."}]},{"type":"paragraph","content":[{"type":"text","text":"In the afternoon we head down to Puigcerdà, capital of Cerdanya, for a stroll by its lake and through the old town before returning to Barcelona."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Good to know"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"If there is no snow, we let you know in advance and offer a date change or a refund."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Food, cable car, sledge or ski rental and ski pass are not included."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Bring warm clothes, waterproof shoes, gloves, sunglasses and sunscreen."}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"The route"}]},{"type":"routeMap","attrs":{"title":"La Molina → Puigcerdà","points":[{"lat":42.3366,"lng":1.9405,"name":"La Molina"},{"lat":42.4342,"lng":1.9265,"name":"Puigcerdà"}]}}]}'::jsonb),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'en', 'price_note', to_jsonb(''::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'en', 'area', to_jsonb('Cerdanya'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'fr', 'title', to_jsonb('Neige à La Molina + Puigcerdà'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'fr', 'summary', to_jsonb('Une journée dans la neige des Pyrénées et une balade au lac de Puigcerdà, avec autocar et guide depuis Barcelone.'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'fr', 'seo_title', to_jsonb('Excursion à la neige à La Molina depuis Barcelone | Tripcelona'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'fr', 'seo_description', to_jsonb('Excursion d''une journée depuis Barcelone à la neige de La Molina et au lac de Puigcerdà. Dimanche 17 janvier 2027, 35 € par personne, autocar et guide.'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'fr', 'meeting_point', to_jsonb('Arc de Triomf, à côté de l''Estació del Nord (C/ d''Alí Bei 80, 08013 Barcelone), à l''extérieur de la gare. Métro L1 Arc de Triomf. Arrivez 15 minutes avant.'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'fr', 'difficulty', to_jsonb('Facile'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'fr', 'inclusions', '["Autocar privé aller-retour depuis Barcelone","Guide Tripcelona toute la journée","Assistance pendant le voyage"]'::jsonb),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'fr', 'exclusions', '["Repas","Télécabine","Location de luge ou de skis","Forfait de ski"]'::jsonb),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'fr', 'packing_list', '["Vêtements chauds","Chaussures imperméables","Gants","Lunettes de soleil","Crème solaire"]'::jsonb),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'fr', 'description', '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Nous passons la journée à La Molina, l''une des plus anciennes stations de ski des Pyrénées catalanes. Pas besoin de skier : c''est une journée pour se promener dans la neige, prendre des photos et faire de la luge."}]},{"type":"paragraph","content":[{"type":"text","text":"L''après-midi, nous descendons à Puigcerdà, capitale de la Cerdagne, pour une balade autour du lac et dans la vieille ville avant de rentrer à Barcelone."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Bon à savoir"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"S''il n''y a pas de neige, nous vous prévenons à l''avance et vous proposons un changement de date ou un remboursement."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Repas, télécabine, location de luge ou de skis et forfait non inclus."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Prévoyez des vêtements chauds, des chaussures imperméables, des gants, des lunettes de soleil et de la crème solaire."}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"L''itinéraire"}]},{"type":"routeMap","attrs":{"title":"La Molina → Puigcerdà","points":[{"lat":42.3366,"lng":1.9405,"name":"La Molina"},{"lat":42.4342,"lng":1.9265,"name":"Puigcerdà"}]}}]}'::jsonb),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'fr', 'price_note', to_jsonb(''::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'fr', 'area', to_jsonb('Cerdagne'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'ca', 'title', to_jsonb('Neu a La Molina + Puigcerdà'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'ca', 'summary', to_jsonb('Un dia a la neu del Pirineu i passeig per l''estany de Puigcerdà, amb autocar i guia des de Barcelona.'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'ca', 'seo_title', to_jsonb('Excursió a la neu a La Molina des de Barcelona | Tripcelona'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'ca', 'seo_description', to_jsonb('Excursió d''un dia des de Barcelona a la neu de La Molina i a l''estany de Puigcerdà. Diumenge 17 de gener de 2027, 35 € per persona, autocar i guia.'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'ca', 'meeting_point', to_jsonb('Arc de Triomf, al costat de l''Estació del Nord (C/ d''Alí Bei 80, 08013 Barcelona), fora de l''estació. Metro L1 Arc de Triomf. Arriba 15 minuts abans.'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'ca', 'difficulty', to_jsonb('Fàcil'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'ca', 'inclusions', '["Autocar privat d''anada i tornada des de Barcelona","Guia de Tripcelona tot el dia","Assistència durant el viatge"]'::jsonb),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'ca', 'exclusions', '["Menjar","Telecabina","Lloguer de trineu o esquís","Forfet"]'::jsonb),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'ca', 'packing_list', '["Roba d''abric","Calçat impermeable","Guants","Ulleres de sol","Crema solar"]'::jsonb),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'ca', 'description', '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Passem el dia a La Molina, una de les estacions d''esquí més antigues del Pirineu català. No cal esquiar: és un dia per passejar per la neu, fer fotos i tirar-se amb trineu."}]},{"type":"paragraph","content":[{"type":"text","text":"A la tarda baixem a Puigcerdà, capital de la Cerdanya, per passejar vora l''estany i pels carrers del nucli antic abans de tornar a Barcelona."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Bo de saber"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Si no hi ha neu, t''avisem amb antelació i t''oferim canvi de data o devolució."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"El menjar, la telecabina, el lloguer de trineu o esquís i el forfet no hi són inclosos."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Porta roba d''abric, calçat impermeable, guants, ulleres de sol i crema solar."}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"La ruta"}]},{"type":"routeMap","attrs":{"title":"La Molina → Puigcerdà","points":[{"lat":42.3366,"lng":1.9405,"name":"La Molina"},{"lat":42.4342,"lng":1.9265,"name":"Puigcerdà"}]}}]}'::jsonb),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'ca', 'price_note', to_jsonb(''::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'ca', 'area', to_jsonb('La Cerdanya'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'it', 'title', to_jsonb('Neve a La Molina + Puigcerdà'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'it', 'summary', to_jsonb('Una giornata sulla neve dei Pirenei e una passeggiata al lago di Puigcerdà, con pullman e guida da Barcellona.'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'it', 'seo_title', to_jsonb('Gita sulla neve a La Molina da Barcellona | Tripcelona'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'it', 'seo_description', to_jsonb('Gita di un giorno da Barcellona sulla neve di La Molina e al lago di Puigcerdà. Domenica 17 gennaio 2027, 35 € a persona, pullman e guida.'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'it', 'meeting_point', to_jsonb('Arc de Triomf, accanto all''Estació del Nord (C/ d''Alí Bei 80, 08013 Barcellona), fuori dalla stazione. Metro L1 Arc de Triomf. Arriva 15 minuti prima.'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'it', 'difficulty', to_jsonb('Facile'::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'it', 'inclusions', '["Pullman privato andata e ritorno da Barcellona","Guida Tripcelona per tutta la giornata","Assistenza durante il viaggio"]'::jsonb),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'it', 'exclusions', '["Pranzo","Cabinovia","Noleggio di slittino o sci","Skipass"]'::jsonb),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'it', 'packing_list', '["Abbigliamento caldo","Scarpe impermeabili","Guanti","Occhiali da sole","Crema solare"]'::jsonb),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'it', 'description', '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Trascorriamo la giornata a La Molina, una delle stazioni sciistiche più antiche dei Pirenei catalani. Non serve sciare: è una giornata per passeggiare sulla neve, fare foto e andare in slittino."}]},{"type":"paragraph","content":[{"type":"text","text":"Nel pomeriggio scendiamo a Puigcerdà, capoluogo della Cerdanya, per una passeggiata intorno al lago e nel centro storico prima di rientrare a Barcellona."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Buono a sapersi"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Se non c''è neve, ti avvisiamo in anticipo e ti offriamo un cambio di data o il rimborso."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Pranzo, cabinovia, noleggio di slittino o sci e skipass non sono inclusi."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Porta abbigliamento caldo, scarpe impermeabili, guanti, occhiali da sole e crema solare."}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Il percorso"}]},{"type":"routeMap","attrs":{"title":"La Molina → Puigcerdà","points":[{"lat":42.3366,"lng":1.9405,"name":"La Molina"},{"lat":42.4342,"lng":1.9265,"name":"Puigcerdà"}]}}]}'::jsonb),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'it', 'price_note', to_jsonb(''::text)),
('tour', 'c2e73a83-14b0-52f5-96a3-024c2486b565'::uuid, 'it', 'area', to_jsonb('Cerdanya'::text)),
('tour_itinerary', 'ce6ca8a6-a814-5b62-be90-0d160a55e2a7'::uuid, 'en', 'title', to_jsonb('Departure from Arc de Triomf (next to Estació del Nord)'::text)),
('tour_itinerary', 'ce6ca8a6-a814-5b62-be90-0d160a55e2a7'::uuid, 'en', 'body', to_jsonb('Please arrive 15 minutes early.'::text)),
('tour_itinerary', 'ce6ca8a6-a814-5b62-be90-0d160a55e2a7'::uuid, 'fr', 'title', to_jsonb('Départ d''Arc de Triomf (à côté de l''Estació del Nord)'::text)),
('tour_itinerary', 'ce6ca8a6-a814-5b62-be90-0d160a55e2a7'::uuid, 'fr', 'body', to_jsonb('Arrivez 15 minutes avant.'::text)),
('tour_itinerary', 'ce6ca8a6-a814-5b62-be90-0d160a55e2a7'::uuid, 'ca', 'title', to_jsonb('Sortida des d''Arc de Triomf (al costat de l''Estació del Nord)'::text)),
('tour_itinerary', 'ce6ca8a6-a814-5b62-be90-0d160a55e2a7'::uuid, 'ca', 'body', to_jsonb('Arriba 15 minuts abans.'::text)),
('tour_itinerary', 'ce6ca8a6-a814-5b62-be90-0d160a55e2a7'::uuid, 'it', 'title', to_jsonb('Partenza da Arc de Triomf (accanto all''Estació del Nord)'::text)),
('tour_itinerary', 'ce6ca8a6-a814-5b62-be90-0d160a55e2a7'::uuid, 'it', 'body', to_jsonb('Arriva 15 minuti prima.'::text)),
('tour_itinerary', 'dc17713d-b50d-55e1-afdc-8c703a6895db'::uuid, 'en', 'title', to_jsonb('Arrival in Carcassonne'::text)),
('tour_itinerary', 'dc17713d-b50d-55e1-afdc-8c703a6895db'::uuid, 'en', 'body', to_jsonb(''::text)),
('tour_itinerary', 'dc17713d-b50d-55e1-afdc-8c703a6895db'::uuid, 'fr', 'title', to_jsonb('Arrivée à Carcassonne'::text)),
('tour_itinerary', 'dc17713d-b50d-55e1-afdc-8c703a6895db'::uuid, 'fr', 'body', to_jsonb(''::text)),
('tour_itinerary', 'dc17713d-b50d-55e1-afdc-8c703a6895db'::uuid, 'ca', 'title', to_jsonb('Arribada a Carcassona'::text)),
('tour_itinerary', 'dc17713d-b50d-55e1-afdc-8c703a6895db'::uuid, 'ca', 'body', to_jsonb(''::text)),
('tour_itinerary', 'dc17713d-b50d-55e1-afdc-8c703a6895db'::uuid, 'it', 'title', to_jsonb('Arrivo a Carcassonne'::text)),
('tour_itinerary', 'dc17713d-b50d-55e1-afdc-8c703a6895db'::uuid, 'it', 'body', to_jsonb(''::text)),
('tour_itinerary', '1275c7ed-74f3-5ffd-b970-7e77986f1f5f'::uuid, 'en', 'title', to_jsonb('Guided walk through the Cité'::text)),
('tour_itinerary', '1275c7ed-74f3-5ffd-b970-7e77986f1f5f'::uuid, 'en', 'body', to_jsonb('With our guide we walk through the medieval city and its walls.'::text)),
('tour_itinerary', '1275c7ed-74f3-5ffd-b970-7e77986f1f5f'::uuid, 'fr', 'title', to_jsonb('Visite guidée de la Cité'::text)),
('tour_itinerary', '1275c7ed-74f3-5ffd-b970-7e77986f1f5f'::uuid, 'fr', 'body', to_jsonb('Avec notre guide, nous parcourons la cité médiévale et ses remparts.'::text)),
('tour_itinerary', '1275c7ed-74f3-5ffd-b970-7e77986f1f5f'::uuid, 'ca', 'title', to_jsonb('Passeig guiat per la Cité'::text)),
('tour_itinerary', '1275c7ed-74f3-5ffd-b970-7e77986f1f5f'::uuid, 'ca', 'body', to_jsonb('Recorrem amb el nostre guia la ciutat medieval i les seves muralles.'::text)),
('tour_itinerary', '1275c7ed-74f3-5ffd-b970-7e77986f1f5f'::uuid, 'it', 'title', to_jsonb('Passeggiata guidata nella Cité'::text)),
('tour_itinerary', '1275c7ed-74f3-5ffd-b970-7e77986f1f5f'::uuid, 'it', 'body', to_jsonb('Con la nostra guida percorriamo la città medievale e le sue mura.'::text)),
('tour_itinerary', '4dd367fb-6956-5e57-ad33-e509db201d5f'::uuid, 'en', 'title', to_jsonb('Free time'::text)),
('tour_itinerary', '4dd367fb-6956-5e57-ad33-e509db201d5f'::uuid, 'en', 'body', to_jsonb('Lunch, streets, shops and the castle (optional).'::text)),
('tour_itinerary', '4dd367fb-6956-5e57-ad33-e509db201d5f'::uuid, 'fr', 'title', to_jsonb('Temps libre'::text)),
('tour_itinerary', '4dd367fb-6956-5e57-ad33-e509db201d5f'::uuid, 'fr', 'body', to_jsonb('Repas, ruelles, boutiques et château (en option).'::text)),
('tour_itinerary', '4dd367fb-6956-5e57-ad33-e509db201d5f'::uuid, 'ca', 'title', to_jsonb('Temps lliure'::text)),
('tour_itinerary', '4dd367fb-6956-5e57-ad33-e509db201d5f'::uuid, 'ca', 'body', to_jsonb('Menjar, carrers, botigues i castell (opcional).'::text)),
('tour_itinerary', '4dd367fb-6956-5e57-ad33-e509db201d5f'::uuid, 'it', 'title', to_jsonb('Tempo libero'::text)),
('tour_itinerary', '4dd367fb-6956-5e57-ad33-e509db201d5f'::uuid, 'it', 'body', to_jsonb('Pranzo, vie, negozi e castello (facoltativo).'::text)),
('tour_itinerary', '98d260b2-69ff-5174-b186-3ac5b8d3b3ef'::uuid, 'en', 'title', to_jsonb('Return to Barcelona'::text)),
('tour_itinerary', '98d260b2-69ff-5174-b186-3ac5b8d3b3ef'::uuid, 'en', 'body', to_jsonb(''::text)),
('tour_itinerary', '98d260b2-69ff-5174-b186-3ac5b8d3b3ef'::uuid, 'fr', 'title', to_jsonb('Retour à Barcelone'::text)),
('tour_itinerary', '98d260b2-69ff-5174-b186-3ac5b8d3b3ef'::uuid, 'fr', 'body', to_jsonb(''::text)),
('tour_itinerary', '98d260b2-69ff-5174-b186-3ac5b8d3b3ef'::uuid, 'ca', 'title', to_jsonb('Tornada a Barcelona'::text)),
('tour_itinerary', '98d260b2-69ff-5174-b186-3ac5b8d3b3ef'::uuid, 'ca', 'body', to_jsonb(''::text)),
('tour_itinerary', '98d260b2-69ff-5174-b186-3ac5b8d3b3ef'::uuid, 'it', 'title', to_jsonb('Rientro a Barcellona'::text)),
('tour_itinerary', '98d260b2-69ff-5174-b186-3ac5b8d3b3ef'::uuid, 'it', 'body', to_jsonb(''::text)),
('tour_itinerary', '95313aed-f347-5ff5-b7ce-39918a46b821'::uuid, 'en', 'title', to_jsonb('Approximate arrival in Barcelona'::text)),
('tour_itinerary', '95313aed-f347-5ff5-b7ce-39918a46b821'::uuid, 'en', 'body', to_jsonb(''::text)),
('tour_itinerary', '95313aed-f347-5ff5-b7ce-39918a46b821'::uuid, 'fr', 'title', to_jsonb('Arrivée approximative à Barcelone'::text)),
('tour_itinerary', '95313aed-f347-5ff5-b7ce-39918a46b821'::uuid, 'fr', 'body', to_jsonb(''::text)),
('tour_itinerary', '95313aed-f347-5ff5-b7ce-39918a46b821'::uuid, 'ca', 'title', to_jsonb('Arribada aproximada a Barcelona'::text)),
('tour_itinerary', '95313aed-f347-5ff5-b7ce-39918a46b821'::uuid, 'ca', 'body', to_jsonb(''::text)),
('tour_itinerary', '95313aed-f347-5ff5-b7ce-39918a46b821'::uuid, 'it', 'title', to_jsonb('Arrivo approssimativo a Barcellona'::text)),
('tour_itinerary', '95313aed-f347-5ff5-b7ce-39918a46b821'::uuid, 'it', 'body', to_jsonb(''::text)),
('tour_faq', '38a62d68-2f45-5139-8a4f-dba664da2468'::uuid, 'en', 'question', to_jsonb('What document do I need?'::text)),
('tour_faq', '38a62d68-2f45-5139-8a4f-dba664da2468'::uuid, 'en', 'answer', to_jsonb('A valid ID card, passport or NIE/TIE.'::text)),
('tour_faq', '38a62d68-2f45-5139-8a4f-dba664da2468'::uuid, 'fr', 'question', to_jsonb('Quel document faut-il ?'::text)),
('tour_faq', '38a62d68-2f45-5139-8a4f-dba664da2468'::uuid, 'fr', 'answer', to_jsonb('Une carte d''identité, un passeport ou un NIE/TIE en cours de validité.'::text)),
('tour_faq', '38a62d68-2f45-5139-8a4f-dba664da2468'::uuid, 'ca', 'question', to_jsonb('Quin document necessito?'::text)),
('tour_faq', '38a62d68-2f45-5139-8a4f-dba664da2468'::uuid, 'ca', 'answer', to_jsonb('DNI, passaport o NIE/TIE vigent.'::text)),
('tour_faq', '38a62d68-2f45-5139-8a4f-dba664da2468'::uuid, 'it', 'question', to_jsonb('Che documento serve?'::text)),
('tour_faq', '38a62d68-2f45-5139-8a4f-dba664da2468'::uuid, 'it', 'answer', to_jsonb('Carta d''identità, passaporto o NIE/TIE validi.'::text)),
('tour_faq', '703e1da6-0534-59b0-b75d-664883941986'::uuid, 'en', 'question', to_jsonb('Is the guided tour included?'::text)),
('tour_faq', '703e1da6-0534-59b0-b75d-664883941986'::uuid, 'en', 'answer', to_jsonb('Yes, the walk through the Cité with our guide.'::text)),
('tour_faq', '703e1da6-0534-59b0-b75d-664883941986'::uuid, 'fr', 'question', to_jsonb('La visite guidée est-elle incluse ?'::text)),
('tour_faq', '703e1da6-0534-59b0-b75d-664883941986'::uuid, 'fr', 'answer', to_jsonb('Oui, la balade dans la Cité avec notre guide.'::text)),
('tour_faq', '703e1da6-0534-59b0-b75d-664883941986'::uuid, 'ca', 'question', to_jsonb('La visita guiada està inclosa?'::text)),
('tour_faq', '703e1da6-0534-59b0-b75d-664883941986'::uuid, 'ca', 'answer', to_jsonb('Sí, el passeig per la Cité amb el nostre guia.'::text)),
('tour_faq', '703e1da6-0534-59b0-b75d-664883941986'::uuid, 'it', 'question', to_jsonb('La visita guidata è inclusa?'::text)),
('tour_faq', '703e1da6-0534-59b0-b75d-664883941986'::uuid, 'it', 'answer', to_jsonb('Sì, la passeggiata nella Cité con la nostra guida.'::text)),
('tour_faq', '117bfafa-1eb0-59d6-b7b5-2211f670ba06'::uuid, 'en', 'question', to_jsonb('What time do we get back?'::text)),
('tour_faq', '117bfafa-1eb0-59d6-b7b5-2211f670ba06'::uuid, 'en', 'answer', to_jsonb('We leave at 17:30 and arrive at about 21:00.'::text)),
('tour_faq', '117bfafa-1eb0-59d6-b7b5-2211f670ba06'::uuid, 'fr', 'question', to_jsonb('À quelle heure rentrons-nous ?'::text)),
('tour_faq', '117bfafa-1eb0-59d6-b7b5-2211f670ba06'::uuid, 'fr', 'answer', to_jsonb('Départ à 17 h 30, arrivée vers 21 h.'::text)),
('tour_faq', '117bfafa-1eb0-59d6-b7b5-2211f670ba06'::uuid, 'ca', 'question', to_jsonb('A quina hora tornem?'::text)),
('tour_faq', '117bfafa-1eb0-59d6-b7b5-2211f670ba06'::uuid, 'ca', 'answer', to_jsonb('Sortida a les 17:30, arribada aprox. a les 21:00.'::text)),
('tour_faq', '117bfafa-1eb0-59d6-b7b5-2211f670ba06'::uuid, 'it', 'question', to_jsonb('A che ora torniamo?'::text)),
('tour_faq', '117bfafa-1eb0-59d6-b7b5-2211f670ba06'::uuid, 'it', 'answer', to_jsonb('Partenza alle 17:30, arrivo verso le 21:00.'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'en', 'title', to_jsonb('Carcassonne, the medieval city'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'en', 'summary', to_jsonb('Explore the medieval Cité of Carcassonne in a day, with coach and guide from Barcelona.'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'en', 'seo_title', to_jsonb('Day trip to Carcassonne from Barcelona | Tripcelona'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'en', 'seo_description', to_jsonb('Day trip from Barcelona to the medieval Cité of Carcassonne, with a guided walk. Sunday 14 February 2027 (Valentine''s Day), €35 per person.'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'en', 'meeting_point', to_jsonb('Arc de Triomf, next to Estació del Nord (C/ d''Alí Bei 80, 08013 Barcelona), outside the station. Metro L1 Arc de Triomf. Please arrive 15 minutes early.'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'en', 'difficulty', to_jsonb('Easy'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'en', 'inclusions', '["Private coach return trip from Barcelona","Tripcelona guide all day","Assistance throughout the trip"]'::jsonb),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'en', 'exclusions', '["Food","Castle entrance (optional)"]'::jsonb),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'en', 'packing_list', '["Valid ID card, passport or NIE/TIE (required)","Comfortable shoes","Warm clothes"]'::jsonb),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'en', 'description', '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Carcassonne holds one of the most complete walled medieval cities in Europe: the Cité, with its double walls, towers and the counts'' castle above the river Aude."}]},{"type":"paragraph","content":[{"type":"text","text":"We arrive mid-morning, explore it with our guide, and then you have the afternoon free to eat, wander its streets and shops or visit the castle on your own."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Good to know"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"We travel to France: bring a valid ID card, passport or NIE/TIE (required)."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Food and the castle entrance (optional) are not included."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Bring comfortable shoes and warm clothes."}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"The route"}]},{"type":"routeMap","attrs":{"title":"Barcelona → Carcassonne","points":[{"lat":41.3911,"lng":2.1806,"name":"Barcelona (Arc de Triomf)"},{"lat":43.2063,"lng":2.3643,"name":"Carcassonne"}]}}]}'::jsonb),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'en', 'price_note', to_jsonb(''::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'en', 'area', to_jsonb('Carcassonne (France)'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'fr', 'title', to_jsonb('Carcassonne, la cité médiévale'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'fr', 'summary', to_jsonb('Découvrez la Cité médiévale de Carcassonne en une journée, avec autocar et guide depuis Barcelone.'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'fr', 'seo_title', to_jsonb('Excursion à Carcassonne depuis Barcelone | Tripcelona'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'fr', 'seo_description', to_jsonb('Excursion d''une journée depuis Barcelone à la Cité médiévale de Carcassonne, avec visite guidée. Dimanche 14 février 2027 (Saint-Valentin), 35 € par personne.'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'fr', 'meeting_point', to_jsonb('Arc de Triomf, à côté de l''Estació del Nord (C/ d''Alí Bei 80, 08013 Barcelone), à l''extérieur de la gare. Métro L1 Arc de Triomf. Arrivez 15 minutes avant.'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'fr', 'difficulty', to_jsonb('Facile'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'fr', 'inclusions', '["Autocar privé aller-retour depuis Barcelone","Guide Tripcelona toute la journée","Assistance pendant le voyage"]'::jsonb),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'fr', 'exclusions', '["Repas","Entrée au château (en option)"]'::jsonb),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'fr', 'packing_list', '["Carte d''identité, passeport ou NIE/TIE en cours de validité (obligatoire)","Chaussures confortables","Vêtements chauds"]'::jsonb),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'fr', 'description', '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Carcassonne abrite l''une des cités médiévales fortifiées les plus complètes d''Europe : la Cité, avec sa double enceinte, ses tours et son château comtal au-dessus de l''Aude."}]},{"type":"paragraph","content":[{"type":"text","text":"Nous arrivons en milieu de matinée, la parcourons avec notre guide, puis vous avez l''après-midi libre pour déjeuner, flâner dans ses rues et boutiques ou visiter le château par vous-même."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Bon à savoir"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Nous allons en France : prenez votre carte d''identité, passeport ou NIE/TIE en cours de validité (obligatoire)."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Le repas et l''entrée au château (en option) ne sont pas inclus."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Prévoyez des chaussures confortables et des vêtements chauds."}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"L''itinéraire"}]},{"type":"routeMap","attrs":{"title":"Barcelona → Carcassonne","points":[{"lat":41.3911,"lng":2.1806,"name":"Barcelona (Arc de Triomf)"},{"lat":43.2063,"lng":2.3643,"name":"Carcassonne"}]}}]}'::jsonb),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'fr', 'price_note', to_jsonb(''::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'fr', 'area', to_jsonb('Carcassonne (France)'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'ca', 'title', to_jsonb('Carcassona, la ciutat medieval'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'ca', 'summary', to_jsonb('Recorre la Cité medieval de Carcassona en un dia, amb autocar i guia des de Barcelona.'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'ca', 'seo_title', to_jsonb('Excursió a Carcassona des de Barcelona | Tripcelona'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'ca', 'seo_description', to_jsonb('Excursió d''un dia des de Barcelona a la Cité medieval de Carcassona, amb passeig guiat. Diumenge 14 de febrer de 2027 (Sant Valentí), 35 € per persona.'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'ca', 'meeting_point', to_jsonb('Arc de Triomf, al costat de l''Estació del Nord (C/ d''Alí Bei 80, 08013 Barcelona), fora de l''estació. Metro L1 Arc de Triomf. Arriba 15 minuts abans.'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'ca', 'difficulty', to_jsonb('Fàcil'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'ca', 'inclusions', '["Autocar privat d''anada i tornada des de Barcelona","Guia de Tripcelona tot el dia","Assistència durant el viatge"]'::jsonb),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'ca', 'exclusions', '["Menjar","Entrada al castell (opcional)"]'::jsonb),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'ca', 'packing_list', '["DNI, passaport o NIE/TIE vigent (obligatori)","Calçat còmode","Roba d''abric"]'::jsonb),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'ca', 'description', '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Carcassona conserva una de les ciutats medievals emmurallades més completes d''Europa: la Cité, amb la doble muralla, les torres i el castell comtal sobre el riu Aude."}]},{"type":"paragraph","content":[{"type":"text","text":"Hi arribem a mig matí, la recorrem amb el nostre guia i després tens la tarda lliure per dinar, perdre''t pels carrers i botigues o visitar el castell pel teu compte."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Bo de saber"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Viatgem a França: porta el DNI, passaport o NIE/TIE vigent (obligatori)."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"El menjar i l''entrada al castell (opcional) no hi són inclosos."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Porta calçat còmode i roba d''abric."}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"La ruta"}]},{"type":"routeMap","attrs":{"title":"Barcelona → Carcassonne","points":[{"lat":41.3911,"lng":2.1806,"name":"Barcelona (Arc de Triomf)"},{"lat":43.2063,"lng":2.3643,"name":"Carcassonne"}]}}]}'::jsonb),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'ca', 'price_note', to_jsonb(''::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'ca', 'area', to_jsonb('Carcassona (França)'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'it', 'title', to_jsonb('Carcassonne, la città medievale'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'it', 'summary', to_jsonb('Scopri la Cité medievale di Carcassonne in un giorno, con pullman e guida da Barcellona.'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'it', 'seo_title', to_jsonb('Gita a Carcassonne da Barcellona | Tripcelona'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'it', 'seo_description', to_jsonb('Gita di un giorno da Barcellona alla Cité medievale di Carcassonne, con passeggiata guidata. Domenica 14 febbraio 2027 (San Valentino), 35 € a persona.'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'it', 'meeting_point', to_jsonb('Arc de Triomf, accanto all''Estació del Nord (C/ d''Alí Bei 80, 08013 Barcellona), fuori dalla stazione. Metro L1 Arc de Triomf. Arriva 15 minuti prima.'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'it', 'difficulty', to_jsonb('Facile'::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'it', 'inclusions', '["Pullman privato andata e ritorno da Barcellona","Guida Tripcelona per tutta la giornata","Assistenza durante il viaggio"]'::jsonb),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'it', 'exclusions', '["Pranzo","Ingresso al castello (facoltativo)"]'::jsonb),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'it', 'packing_list', '["Carta d''identità, passaporto o NIE/TIE validi (obbligatorio)","Scarpe comode","Abbigliamento caldo"]'::jsonb),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'it', 'description', '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Carcassonne custodisce una delle città medievali fortificate più complete d''Europa: la Cité, con la doppia cinta di mura, le torri e il castello comitale sul fiume Aude."}]},{"type":"paragraph","content":[{"type":"text","text":"Arriviamo a metà mattina, la visitiamo con la nostra guida e poi hai il pomeriggio libero per pranzare, girare tra vie e negozi o visitare il castello per conto tuo."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Buono a sapersi"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Andiamo in Francia: porta carta d''identità, passaporto o NIE/TIE validi (obbligatorio)."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Pranzo e ingresso al castello (facoltativo) non sono inclusi."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Porta scarpe comode e abbigliamento caldo."}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Il percorso"}]},{"type":"routeMap","attrs":{"title":"Barcelona → Carcassonne","points":[{"lat":41.3911,"lng":2.1806,"name":"Barcelona (Arc de Triomf)"},{"lat":43.2063,"lng":2.3643,"name":"Carcassonne"}]}}]}'::jsonb),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'it', 'price_note', to_jsonb(''::text)),
('tour', '28f1342a-81a9-5164-b459-e030a7701332'::uuid, 'it', 'area', to_jsonb('Carcassonne (Francia)'::text)),
('tour_itinerary', '2b748cd3-005f-4e7a-9ba7-b07599c26b67'::uuid, 'en', 'title', to_jsonb('Departure from Arc de Triomf (next to Estació del Nord)'::text)),
('tour_itinerary', '2b748cd3-005f-4e7a-9ba7-b07599c26b67'::uuid, 'en', 'body', to_jsonb('Please arrive 15 minutes early.'::text)),
('tour_itinerary', '2b748cd3-005f-4e7a-9ba7-b07599c26b67'::uuid, 'fr', 'title', to_jsonb('Départ d''Arc de Triomf (à côté de l''Estació del Nord)'::text)),
('tour_itinerary', '2b748cd3-005f-4e7a-9ba7-b07599c26b67'::uuid, 'fr', 'body', to_jsonb('Arrivez 15 minutes avant.'::text)),
('tour_itinerary', '2b748cd3-005f-4e7a-9ba7-b07599c26b67'::uuid, 'ca', 'title', to_jsonb('Sortida des d''Arc de Triomf (al costat de l''Estació del Nord)'::text)),
('tour_itinerary', '2b748cd3-005f-4e7a-9ba7-b07599c26b67'::uuid, 'ca', 'body', to_jsonb('Arriba 15 minuts abans.'::text)),
('tour_itinerary', '2b748cd3-005f-4e7a-9ba7-b07599c26b67'::uuid, 'it', 'title', to_jsonb('Partenza da Arc de Triomf (accanto all''Estació del Nord)'::text)),
('tour_itinerary', '2b748cd3-005f-4e7a-9ba7-b07599c26b67'::uuid, 'it', 'body', to_jsonb('Arriva 15 minuti prima.'::text)),
('tour_itinerary', 'd5242053-863f-4eb7-9bd5-6b8b1ce180ca'::uuid, 'en', 'title', to_jsonb('Arrival in Queralbs'::text)),
('tour_itinerary', 'd5242053-863f-4eb7-9bd5-6b8b1ce180ca'::uuid, 'en', 'body', to_jsonb('A walk around the stone village.'::text)),
('tour_itinerary', 'd5242053-863f-4eb7-9bd5-6b8b1ce180ca'::uuid, 'fr', 'title', to_jsonb('Arrivée à Queralbs'::text)),
('tour_itinerary', 'd5242053-863f-4eb7-9bd5-6b8b1ce180ca'::uuid, 'fr', 'body', to_jsonb('Balade dans le village de pierre.'::text)),
('tour_itinerary', 'd5242053-863f-4eb7-9bd5-6b8b1ce180ca'::uuid, 'ca', 'title', to_jsonb('Arribada a Queralbs'::text)),
('tour_itinerary', 'd5242053-863f-4eb7-9bd5-6b8b1ce180ca'::uuid, 'ca', 'body', to_jsonb('Passeig pel poble de pedra.'::text)),
('tour_itinerary', 'd5242053-863f-4eb7-9bd5-6b8b1ce180ca'::uuid, 'it', 'title', to_jsonb('Arrivo a Queralbs'::text)),
('tour_itinerary', 'd5242053-863f-4eb7-9bd5-6b8b1ce180ca'::uuid, 'it', 'body', to_jsonb('Passeggiata nel borgo di pietra.'::text)),
('tour_itinerary', '32ab1186-cbbc-4a45-9cfe-a3837e7868a5'::uuid, 'en', 'title', to_jsonb('Rack railway up to Núria'::text)),
('tour_itinerary', '32ab1186-cbbc-4a45-9cfe-a3837e7868a5'::uuid, 'en', 'body', to_jsonb('We all go up together. Ticket not included (about €30, paid on the day).'::text)),
('tour_itinerary', '32ab1186-cbbc-4a45-9cfe-a3837e7868a5'::uuid, 'fr', 'title', to_jsonb('Montée en crémaillère à Núria'::text)),
('tour_itinerary', '32ab1186-cbbc-4a45-9cfe-a3837e7868a5'::uuid, 'fr', 'body', to_jsonb('Nous montons tous ensemble. Billet non inclus (environ 30 €, à payer sur place).'::text)),
('tour_itinerary', '32ab1186-cbbc-4a45-9cfe-a3837e7868a5'::uuid, 'ca', 'title', to_jsonb('Pujada en Cremallera a Núria'::text)),
('tour_itinerary', '32ab1186-cbbc-4a45-9cfe-a3837e7868a5'::uuid, 'ca', 'body', to_jsonb('Pugem tots junts. Bitllet no inclòs (aprox. 30 €, es paga allà).'::text)),
('tour_itinerary', '32ab1186-cbbc-4a45-9cfe-a3837e7868a5'::uuid, 'it', 'title', to_jsonb('Salita in cremagliera a Núria'::text)),
('tour_itinerary', '32ab1186-cbbc-4a45-9cfe-a3837e7868a5'::uuid, 'it', 'body', to_jsonb('Saliamo tutti insieme. Biglietto non incluso (circa 30 €, si paga sul posto).'::text)),
('tour_itinerary', '96806cee-0bda-4b55-ac0b-73fce05df063'::uuid, 'en', 'title', to_jsonb('Free time in the Vall de Núria'::text)),
('tour_itinerary', '96806cee-0bda-4b55-ac0b-73fce05df063'::uuid, 'en', 'body', to_jsonb('Sanctuary, lake, snow and cable car.'::text)),
('tour_itinerary', '96806cee-0bda-4b55-ac0b-73fce05df063'::uuid, 'fr', 'title', to_jsonb('Temps libre dans la Vall de Núria'::text)),
('tour_itinerary', '96806cee-0bda-4b55-ac0b-73fce05df063'::uuid, 'fr', 'body', to_jsonb('Sanctuaire, lac, neige et téléphérique.'::text)),
('tour_itinerary', '96806cee-0bda-4b55-ac0b-73fce05df063'::uuid, 'ca', 'title', to_jsonb('Temps lliure a la Vall de Núria'::text)),
('tour_itinerary', '96806cee-0bda-4b55-ac0b-73fce05df063'::uuid, 'ca', 'body', to_jsonb('Santuari, estany, neu i telefèric.'::text)),
('tour_itinerary', '96806cee-0bda-4b55-ac0b-73fce05df063'::uuid, 'it', 'title', to_jsonb('Tempo libero nella Vall de Núria'::text)),
('tour_itinerary', '96806cee-0bda-4b55-ac0b-73fce05df063'::uuid, 'it', 'body', to_jsonb('Santuario, lago, neve e funivia.'::text)),
('tour_itinerary', '6bdc49fe-a01b-5e36-868e-04cf2abe6493'::uuid, 'en', 'title', to_jsonb('Rack railway back down'::text)),
('tour_itinerary', '6bdc49fe-a01b-5e36-868e-04cf2abe6493'::uuid, 'en', 'body', to_jsonb(''::text)),
('tour_itinerary', '6bdc49fe-a01b-5e36-868e-04cf2abe6493'::uuid, 'fr', 'title', to_jsonb('Descente en crémaillère'::text)),
('tour_itinerary', '6bdc49fe-a01b-5e36-868e-04cf2abe6493'::uuid, 'fr', 'body', to_jsonb(''::text)),
('tour_itinerary', '6bdc49fe-a01b-5e36-868e-04cf2abe6493'::uuid, 'ca', 'title', to_jsonb('Baixada en Cremallera'::text)),
('tour_itinerary', '6bdc49fe-a01b-5e36-868e-04cf2abe6493'::uuid, 'ca', 'body', to_jsonb(''::text)),
('tour_itinerary', '6bdc49fe-a01b-5e36-868e-04cf2abe6493'::uuid, 'it', 'title', to_jsonb('Discesa in cremagliera'::text)),
('tour_itinerary', '6bdc49fe-a01b-5e36-868e-04cf2abe6493'::uuid, 'it', 'body', to_jsonb(''::text)),
('tour_itinerary', 'c7e093c2-cc1d-51f8-98ed-dc73abaf4f9d'::uuid, 'en', 'title', to_jsonb('Return to Barcelona'::text)),
('tour_itinerary', 'c7e093c2-cc1d-51f8-98ed-dc73abaf4f9d'::uuid, 'en', 'body', to_jsonb(''::text)),
('tour_itinerary', 'c7e093c2-cc1d-51f8-98ed-dc73abaf4f9d'::uuid, 'fr', 'title', to_jsonb('Retour à Barcelone'::text)),
('tour_itinerary', 'c7e093c2-cc1d-51f8-98ed-dc73abaf4f9d'::uuid, 'fr', 'body', to_jsonb(''::text)),
('tour_itinerary', 'c7e093c2-cc1d-51f8-98ed-dc73abaf4f9d'::uuid, 'ca', 'title', to_jsonb('Tornada a Barcelona'::text)),
('tour_itinerary', 'c7e093c2-cc1d-51f8-98ed-dc73abaf4f9d'::uuid, 'ca', 'body', to_jsonb(''::text)),
('tour_itinerary', 'c7e093c2-cc1d-51f8-98ed-dc73abaf4f9d'::uuid, 'it', 'title', to_jsonb('Rientro a Barcellona'::text)),
('tour_itinerary', 'c7e093c2-cc1d-51f8-98ed-dc73abaf4f9d'::uuid, 'it', 'body', to_jsonb(''::text)),
('tour_itinerary', '39dd3621-4061-5263-b3af-67bc921bb88c'::uuid, 'en', 'title', to_jsonb('Approximate arrival in Barcelona'::text)),
('tour_itinerary', '39dd3621-4061-5263-b3af-67bc921bb88c'::uuid, 'en', 'body', to_jsonb(''::text)),
('tour_itinerary', '39dd3621-4061-5263-b3af-67bc921bb88c'::uuid, 'fr', 'title', to_jsonb('Arrivée approximative à Barcelone'::text)),
('tour_itinerary', '39dd3621-4061-5263-b3af-67bc921bb88c'::uuid, 'fr', 'body', to_jsonb(''::text)),
('tour_itinerary', '39dd3621-4061-5263-b3af-67bc921bb88c'::uuid, 'ca', 'title', to_jsonb('Arribada aproximada a Barcelona'::text)),
('tour_itinerary', '39dd3621-4061-5263-b3af-67bc921bb88c'::uuid, 'ca', 'body', to_jsonb(''::text)),
('tour_itinerary', '39dd3621-4061-5263-b3af-67bc921bb88c'::uuid, 'it', 'title', to_jsonb('Arrivo approssimativo a Barcellona'::text)),
('tour_itinerary', '39dd3621-4061-5263-b3af-67bc921bb88c'::uuid, 'it', 'body', to_jsonb(''::text)),
('tour_faq', '31c0235a-45f4-5f77-ba77-6a2ff6901a96'::uuid, 'en', 'question', to_jsonb('Is the rack railway included?'::text)),
('tour_faq', '31c0235a-45f4-5f77-ba77-6a2ff6901a96'::uuid, 'en', 'answer', to_jsonb('No, it costs about €30 and is paid on the day; we all go up together.'::text)),
('tour_faq', '31c0235a-45f4-5f77-ba77-6a2ff6901a96'::uuid, 'fr', 'question', to_jsonb('Le train à crémaillère est-il inclus ?'::text)),
('tour_faq', '31c0235a-45f4-5f77-ba77-6a2ff6901a96'::uuid, 'fr', 'answer', to_jsonb('Non, il coûte environ 30 € et se paie sur place ; nous montons tous ensemble.'::text)),
('tour_faq', '31c0235a-45f4-5f77-ba77-6a2ff6901a96'::uuid, 'ca', 'question', to_jsonb('El Cremallera està inclòs?'::text)),
('tour_faq', '31c0235a-45f4-5f77-ba77-6a2ff6901a96'::uuid, 'ca', 'answer', to_jsonb('No, costa aprox. 30 € i es paga allà; pugem tots junts.'::text)),
('tour_faq', '31c0235a-45f4-5f77-ba77-6a2ff6901a96'::uuid, 'it', 'question', to_jsonb('La cremagliera è inclusa?'::text)),
('tour_faq', '31c0235a-45f4-5f77-ba77-6a2ff6901a96'::uuid, 'it', 'answer', to_jsonb('No, costa circa 30 € e si paga sul posto; saliamo tutti insieme.'::text)),
('tour_faq', '049ac456-7422-5462-8a8a-6c62d5fb018a'::uuid, 'en', 'question', to_jsonb('Is there snow in March?'::text)),
('tour_faq', '049ac456-7422-5462-8a8a-6c62d5fb018a'::uuid, 'en', 'answer', to_jsonb('Usually yes, in the Vall de Núria.'::text)),
('tour_faq', '049ac456-7422-5462-8a8a-6c62d5fb018a'::uuid, 'fr', 'question', to_jsonb('Y a-t-il de la neige en mars ?'::text)),
('tour_faq', '049ac456-7422-5462-8a8a-6c62d5fb018a'::uuid, 'fr', 'answer', to_jsonb('Normalement oui, dans la Vall de Núria.'::text)),
('tour_faq', '049ac456-7422-5462-8a8a-6c62d5fb018a'::uuid, 'ca', 'question', to_jsonb('Hi ha neu al març?'::text)),
('tour_faq', '049ac456-7422-5462-8a8a-6c62d5fb018a'::uuid, 'ca', 'answer', to_jsonb('Normalment sí, a la Vall de Núria.'::text)),
('tour_faq', '049ac456-7422-5462-8a8a-6c62d5fb018a'::uuid, 'it', 'question', to_jsonb('C''è neve a marzo?'::text)),
('tour_faq', '049ac456-7422-5462-8a8a-6c62d5fb018a'::uuid, 'it', 'answer', to_jsonb('Di solito sì, nella Vall de Núria.'::text)),
('tour_faq', 'c51556ba-29d9-5ca0-853f-fa7b3f3c7e02'::uuid, 'en', 'question', to_jsonb('Can I bring food?'::text)),
('tour_faq', 'c51556ba-29d9-5ca0-853f-fa7b3f3c7e02'::uuid, 'en', 'answer', to_jsonb('Yes, there are picnic areas.'::text)),
('tour_faq', 'c51556ba-29d9-5ca0-853f-fa7b3f3c7e02'::uuid, 'fr', 'question', to_jsonb('Puis-je apporter un repas ?'::text)),
('tour_faq', 'c51556ba-29d9-5ca0-853f-fa7b3f3c7e02'::uuid, 'fr', 'answer', to_jsonb('Oui, il y a des aires de pique-nique.'::text)),
('tour_faq', 'c51556ba-29d9-5ca0-853f-fa7b3f3c7e02'::uuid, 'ca', 'question', to_jsonb('Puc portar menjar?'::text)),
('tour_faq', 'c51556ba-29d9-5ca0-853f-fa7b3f3c7e02'::uuid, 'ca', 'answer', to_jsonb('Sí, hi ha zones de pícnic.'::text)),
('tour_faq', 'c51556ba-29d9-5ca0-853f-fa7b3f3c7e02'::uuid, 'it', 'question', to_jsonb('Posso portare da mangiare?'::text)),
('tour_faq', 'c51556ba-29d9-5ca0-853f-fa7b3f3c7e02'::uuid, 'it', 'answer', to_jsonb('Sì, ci sono aree picnic.'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'en', 'title', to_jsonb('Queralbs + Vall de Núria'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'en', 'summary', to_jsonb('A stone village, the rack railway and the snow of the Vall de Núria, with coach and guide from Barcelona.'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'en', 'seo_title', to_jsonb('Day trip to Vall de Núria and Queralbs from Barcelona | Tripcelona'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'en', 'seo_description', to_jsonb('Day trip from Barcelona to Queralbs and the Vall de Núria with coach and guide. Sunday 7 March 2027, €35 per person (rack railway extra).'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'en', 'meeting_point', to_jsonb('Arc de Triomf, next to Estació del Nord (C/ d''Alí Bei 80, 08013 Barcelona), outside the station. Metro L1 Arc de Triomf. Please arrive 15 minutes early.'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'en', 'difficulty', to_jsonb('Easy'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'en', 'inclusions', '["Private coach return trip from Barcelona","Tripcelona guide all day","Assistance throughout the trip"]'::jsonb),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'en', 'exclusions', '["Queralbs–Núria rack railway (about €30, paid on the day; includes the cable car)","Food"]'::jsonb),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'en', 'packing_list', '["Warm clothes","Hiking shoes","Gloves","Sunglasses","Food if you want a picnic"]'::jsonb),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'en', 'description', '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"We start in Queralbs, a village of stone houses and slate roofs at 1,220 metres, with the Romanesque church of Sant Jaume."}]},{"type":"paragraph","content":[{"type":"text","text":"From there we all take the rack railway up to the Vall de Núria, at almost 2,000 metres: a valley you cannot reach by car, with its sanctuary, its lake and, usually in March, snow. You have free time to enjoy it before heading down."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Good to know"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"The rack railway is not included: about €30 per person, paid on the day, cable car included."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Food is not included; there are picnic areas if you bring your own."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Bring warm clothes, hiking shoes, gloves and sunglasses."}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"The route"}]},{"type":"routeMap","attrs":{"title":"Queralbs → Vall de Núria","points":[{"lat":42.2706,"lng":2.1636,"name":"Queralbs"},{"lat":42.3973,"lng":2.1533,"name":"Santuario de Núria"}]}}]}'::jsonb),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'en', 'price_note', to_jsonb('Rack railway not included: about €30 per person, paid on the day (cable car included). We all go up together.'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'fr', 'title', to_jsonb('Queralbs + Vall de Núria'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'fr', 'summary', to_jsonb('Un village de pierre, le train à crémaillère et la neige de la Vall de Núria, avec autocar et guide depuis Barcelone.'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'fr', 'seo_title', to_jsonb('Excursion à la Vall de Núria et Queralbs depuis Barcelone | Tripcelona'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'fr', 'seo_description', to_jsonb('Excursion d''une journée depuis Barcelone à Queralbs et la Vall de Núria avec autocar et guide. Dimanche 7 mars 2027, 35 € par personne (crémaillère en sus).'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'fr', 'meeting_point', to_jsonb('Arc de Triomf, à côté de l''Estació del Nord (C/ d''Alí Bei 80, 08013 Barcelone), à l''extérieur de la gare. Métro L1 Arc de Triomf. Arrivez 15 minutes avant.'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'fr', 'difficulty', to_jsonb('Facile'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'fr', 'inclusions', '["Autocar privé aller-retour depuis Barcelone","Guide Tripcelona toute la journée","Assistance pendant le voyage"]'::jsonb),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'fr', 'exclusions', '["Train à crémaillère Queralbs–Núria (environ 30 €, à payer sur place ; téléphérique compris)","Repas"]'::jsonb),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'fr', 'packing_list', '["Vêtements chauds","Chaussures de montagne","Gants","Lunettes de soleil","Un repas si vous voulez pique-niquer"]'::jsonb),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'fr', 'description', '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Nous commençons à Queralbs, un village de maisons en pierre et toits d''ardoise à 1 220 mètres, avec l''église romane de Sant Jaume."}]},{"type":"paragraph","content":[{"type":"text","text":"De là, nous montons tous ensemble en train à crémaillère à la Vall de Núria, à presque 2 000 mètres : une vallée inaccessible en voiture, avec son sanctuaire, son lac et, normalement en mars, de la neige. Vous avez du temps libre pour en profiter avant de redescendre."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Bon à savoir"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Le train à crémaillère n''est pas inclus : environ 30 € par personne, à payer sur place, téléphérique compris."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Le repas n''est pas inclus ; il y a des aires de pique-nique."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Prévoyez des vêtements chauds, des chaussures de montagne, des gants et des lunettes de soleil."}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"L''itinéraire"}]},{"type":"routeMap","attrs":{"title":"Queralbs → Vall de Núria","points":[{"lat":42.2706,"lng":2.1636,"name":"Queralbs"},{"lat":42.3973,"lng":2.1533,"name":"Santuario de Núria"}]}}]}'::jsonb),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'fr', 'price_note', to_jsonb('Train à crémaillère non inclus : environ 30 € par personne, à payer sur place (téléphérique compris). Nous montons tous ensemble.'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'ca', 'title', to_jsonb('Queralbs + Vall de Núria'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'ca', 'summary', to_jsonb('Poble de pedra, tren Cremallera i la neu de la Vall de Núria, amb autocar i guia des de Barcelona.'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'ca', 'seo_title', to_jsonb('Excursió a la Vall de Núria i Queralbs des de Barcelona | Tripcelona'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'ca', 'seo_description', to_jsonb('Excursió d''un dia des de Barcelona a Queralbs i la Vall de Núria amb autocar i guia. Diumenge 7 de març de 2027, 35 € per persona (Cremallera a part).'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'ca', 'meeting_point', to_jsonb('Arc de Triomf, al costat de l''Estació del Nord (C/ d''Alí Bei 80, 08013 Barcelona), fora de l''estació. Metro L1 Arc de Triomf. Arriba 15 minuts abans.'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'ca', 'difficulty', to_jsonb('Fàcil'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'ca', 'inclusions', '["Autocar privat d''anada i tornada des de Barcelona","Guia de Tripcelona tot el dia","Assistència durant el viatge"]'::jsonb),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'ca', 'exclusions', '["Tren Cremallera Queralbs–Núria (aprox. 30 €, es paga allà; inclou el telefèric)","Menjar"]'::jsonb),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'ca', 'packing_list', '["Roba d''abric","Calçat de muntanya","Guants","Ulleres de sol","Menjar si vols fer pícnic"]'::jsonb),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'ca', 'description', '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Comencem a Queralbs, un poble de cases de pedra i teulades de pissarra a 1.220 metres, amb l''església romànica de Sant Jaume."}]},{"type":"paragraph","content":[{"type":"text","text":"D''allà pugem tots junts amb el tren Cremallera a la Vall de Núria, a gairebé 2.000 metres: una vall on no s''arriba en cotxe, amb el santuari, l''estany i, normalment al març, neu. Tens temps lliure per gaudir-la abans de baixar."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Bo de saber"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"El tren Cremallera no hi és inclòs: aprox. 30 € per persona, es paga allà i inclou el telefèric."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"El menjar no hi és inclòs; hi ha zones de pícnic si vols portar el teu."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Porta roba d''abric, calçat de muntanya, guants i ulleres de sol."}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"La ruta"}]},{"type":"routeMap","attrs":{"title":"Queralbs → Vall de Núria","points":[{"lat":42.2706,"lng":2.1636,"name":"Queralbs"},{"lat":42.3973,"lng":2.1533,"name":"Santuario de Núria"}]}}]}'::jsonb),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'ca', 'price_note', to_jsonb('Tren Cremallera no inclòs: aprox. 30 € per persona, es paga allà (inclou el telefèric). Pugem tots junts.'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'it', 'title', to_jsonb('Queralbs + Vall de Núria'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'it', 'summary', to_jsonb('Un borgo di pietra, il trenino a cremagliera e la neve della Vall de Núria, con pullman e guida da Barcellona.'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'it', 'seo_title', to_jsonb('Gita alla Vall de Núria e Queralbs da Barcellona | Tripcelona'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'it', 'seo_description', to_jsonb('Gita di un giorno da Barcellona a Queralbs e alla Vall de Núria con pullman e guida. Domenica 7 marzo 2027, 35 € a persona (cremagliera a parte).'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'it', 'meeting_point', to_jsonb('Arc de Triomf, accanto all''Estació del Nord (C/ d''Alí Bei 80, 08013 Barcellona), fuori dalla stazione. Metro L1 Arc de Triomf. Arriva 15 minuti prima.'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'it', 'difficulty', to_jsonb('Facile'::text)),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'it', 'inclusions', '["Pullman privato andata e ritorno da Barcellona","Guida Tripcelona per tutta la giornata","Assistenza durante il viaggio"]'::jsonb),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'it', 'exclusions', '["Trenino a cremagliera Queralbs–Núria (circa 30 €, si paga sul posto; funivia inclusa)","Pranzo"]'::jsonb),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'it', 'packing_list', '["Abbigliamento caldo","Scarpe da montagna","Guanti","Occhiali da sole","Pranzo al sacco se vuoi fare un picnic"]'::jsonb),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'it', 'description', '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Iniziamo a Queralbs, un borgo di case in pietra e tetti di ardesia a 1.220 metri, con la chiesa romanica di Sant Jaume."}]},{"type":"paragraph","content":[{"type":"text","text":"Da lì saliamo tutti insieme con il trenino a cremagliera alla Vall de Núria, a quasi 2.000 metri: una valle che non si raggiunge in auto, con il santuario, il lago e, di solito a marzo, la neve. Hai tempo libero per godertela prima di scendere."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Buono a sapersi"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"La cremagliera non è inclusa: circa 30 € a persona, si paga sul posto, funivia inclusa."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Il pranzo non è incluso; ci sono aree picnic se vuoi portarlo."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Porta abbigliamento caldo, scarpe da montagna, guanti e occhiali da sole."}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Il percorso"}]},{"type":"routeMap","attrs":{"title":"Queralbs → Vall de Núria","points":[{"lat":42.2706,"lng":2.1636,"name":"Queralbs"},{"lat":42.3973,"lng":2.1533,"name":"Santuario de Núria"}]}}]}'::jsonb),
('tour', 'fd53a1d1-fcc4-4e2d-9f6c-8f951d8c8eaa'::uuid, 'it', 'price_note', to_jsonb('Trenino a cremagliera non incluso: circa 30 € a persona, si paga sul posto (funivia inclusa). Saliamo tutti insieme.'::text)),
('tour_itinerary', 'b47b7da3-5d6c-4924-9cbe-7a5aeaa85109'::uuid, 'en', 'title', to_jsonb('Departure from Arc de Triomf (next to Estació del Nord)'::text)),
('tour_itinerary', 'b47b7da3-5d6c-4924-9cbe-7a5aeaa85109'::uuid, 'en', 'body', to_jsonb('Please arrive 15 minutes early.'::text)),
('tour_itinerary', 'b47b7da3-5d6c-4924-9cbe-7a5aeaa85109'::uuid, 'fr', 'title', to_jsonb('Départ d''Arc de Triomf (à côté de l''Estació del Nord)'::text)),
('tour_itinerary', 'b47b7da3-5d6c-4924-9cbe-7a5aeaa85109'::uuid, 'fr', 'body', to_jsonb('Arrivez 15 minutes avant.'::text)),
('tour_itinerary', 'b47b7da3-5d6c-4924-9cbe-7a5aeaa85109'::uuid, 'ca', 'title', to_jsonb('Sortida des d''Arc de Triomf (al costat de l''Estació del Nord)'::text)),
('tour_itinerary', 'b47b7da3-5d6c-4924-9cbe-7a5aeaa85109'::uuid, 'ca', 'body', to_jsonb('Arriba 15 minuts abans.'::text)),
('tour_itinerary', 'b47b7da3-5d6c-4924-9cbe-7a5aeaa85109'::uuid, 'it', 'title', to_jsonb('Partenza da Arc de Triomf (accanto all''Estació del Nord)'::text)),
('tour_itinerary', 'b47b7da3-5d6c-4924-9cbe-7a5aeaa85109'::uuid, 'it', 'body', to_jsonb('Arriva 15 minuti prima.'::text)),
('tour_itinerary', 'd73c134e-8e49-460f-a6f8-066b8757629f'::uuid, 'en', 'title', to_jsonb('Arrival in Alquézar'::text)),
('tour_itinerary', 'd73c134e-8e49-460f-a6f8-066b8757629f'::uuid, 'en', 'body', to_jsonb(''::text)),
('tour_itinerary', 'd73c134e-8e49-460f-a6f8-066b8757629f'::uuid, 'fr', 'title', to_jsonb('Arrivée à Alquézar'::text)),
('tour_itinerary', 'd73c134e-8e49-460f-a6f8-066b8757629f'::uuid, 'fr', 'body', to_jsonb(''::text)),
('tour_itinerary', 'd73c134e-8e49-460f-a6f8-066b8757629f'::uuid, 'ca', 'title', to_jsonb('Arribada a Alquézar'::text)),
('tour_itinerary', 'd73c134e-8e49-460f-a6f8-066b8757629f'::uuid, 'ca', 'body', to_jsonb(''::text)),
('tour_itinerary', 'd73c134e-8e49-460f-a6f8-066b8757629f'::uuid, 'it', 'title', to_jsonb('Arrivo ad Alquézar'::text)),
('tour_itinerary', 'd73c134e-8e49-460f-a6f8-066b8757629f'::uuid, 'it', 'body', to_jsonb(''::text)),
('tour_itinerary', '1b1ef506-2157-424b-8cee-6e5beb708ad9'::uuid, 'en', 'title', to_jsonb('Walkways route (about 2 h)'::text)),
('tour_itinerary', '1b1ef506-2157-424b-8cee-6e5beb708ad9'::uuid, 'en', 'body', to_jsonb('Walkways over the River Vero canyon, about 3 km with steps. Entrance €5 in cash, paid on the day.'::text)),
('tour_itinerary', '1b1ef506-2157-424b-8cee-6e5beb708ad9'::uuid, 'fr', 'title', to_jsonb('Parcours des Passerelles (environ 2 h)'::text)),
('tour_itinerary', '1b1ef506-2157-424b-8cee-6e5beb708ad9'::uuid, 'fr', 'body', to_jsonb('Passerelles au-dessus du canyon du Vero, environ 3 km avec des escaliers. Entrée 5 € en espèces, sur place.'::text)),
('tour_itinerary', '1b1ef506-2157-424b-8cee-6e5beb708ad9'::uuid, 'ca', 'title', to_jsonb('Ruta de les Passarel·les (unes 2 h)'::text)),
('tour_itinerary', '1b1ef506-2157-424b-8cee-6e5beb708ad9'::uuid, 'ca', 'body', to_jsonb('Passarel·les sobre el canyó del riu Vero, uns 3 km amb escales. Entrada 5 € en efectiu, es paga allà.'::text)),
('tour_itinerary', '1b1ef506-2157-424b-8cee-6e5beb708ad9'::uuid, 'it', 'title', to_jsonb('Percorso delle Passerelle (circa 2 h)'::text)),
('tour_itinerary', '1b1ef506-2157-424b-8cee-6e5beb708ad9'::uuid, 'it', 'body', to_jsonb('Passerelle sul canyon del fiume Vero, circa 3 km con scale. Ingresso 5 € in contanti, si paga sul posto.'::text)),
('tour_itinerary', '713f53cb-9f7b-47fc-8399-8c3bcb46e8a1'::uuid, 'en', 'title', to_jsonb('Free time'::text)),
('tour_itinerary', '713f53cb-9f7b-47fc-8399-8c3bcb46e8a1'::uuid, 'en', 'body', to_jsonb('Lunch, a walk around the village and a swim in the river.'::text)),
('tour_itinerary', '713f53cb-9f7b-47fc-8399-8c3bcb46e8a1'::uuid, 'fr', 'title', to_jsonb('Temps libre'::text)),
('tour_itinerary', '713f53cb-9f7b-47fc-8399-8c3bcb46e8a1'::uuid, 'fr', 'body', to_jsonb('Repas, balade dans le village et baignade dans la rivière.'::text)),
('tour_itinerary', '713f53cb-9f7b-47fc-8399-8c3bcb46e8a1'::uuid, 'ca', 'title', to_jsonb('Temps lliure'::text)),
('tour_itinerary', '713f53cb-9f7b-47fc-8399-8c3bcb46e8a1'::uuid, 'ca', 'body', to_jsonb('Dinar, passeig pel poble i bany al riu.'::text)),
('tour_itinerary', '713f53cb-9f7b-47fc-8399-8c3bcb46e8a1'::uuid, 'it', 'title', to_jsonb('Tempo libero'::text)),
('tour_itinerary', '713f53cb-9f7b-47fc-8399-8c3bcb46e8a1'::uuid, 'it', 'body', to_jsonb('Pranzo, passeggiata nel borgo e bagno nel fiume.'::text)),
('tour_itinerary', '9abd4dcf-1840-4b65-9711-71a71c900892'::uuid, 'en', 'title', to_jsonb('Return to Barcelona'::text)),
('tour_itinerary', '9abd4dcf-1840-4b65-9711-71a71c900892'::uuid, 'en', 'body', to_jsonb(''::text)),
('tour_itinerary', '9abd4dcf-1840-4b65-9711-71a71c900892'::uuid, 'fr', 'title', to_jsonb('Retour à Barcelone'::text)),
('tour_itinerary', '9abd4dcf-1840-4b65-9711-71a71c900892'::uuid, 'fr', 'body', to_jsonb(''::text)),
('tour_itinerary', '9abd4dcf-1840-4b65-9711-71a71c900892'::uuid, 'ca', 'title', to_jsonb('Tornada a Barcelona'::text)),
('tour_itinerary', '9abd4dcf-1840-4b65-9711-71a71c900892'::uuid, 'ca', 'body', to_jsonb(''::text)),
('tour_itinerary', '9abd4dcf-1840-4b65-9711-71a71c900892'::uuid, 'it', 'title', to_jsonb('Rientro a Barcellona'::text)),
('tour_itinerary', '9abd4dcf-1840-4b65-9711-71a71c900892'::uuid, 'it', 'body', to_jsonb(''::text)),
('tour_itinerary', '8f7a1202-25bc-4357-8ea7-747c87641a97'::uuid, 'en', 'title', to_jsonb('Approximate arrival in Barcelona'::text)),
('tour_itinerary', '8f7a1202-25bc-4357-8ea7-747c87641a97'::uuid, 'en', 'body', to_jsonb(''::text)),
('tour_itinerary', '8f7a1202-25bc-4357-8ea7-747c87641a97'::uuid, 'fr', 'title', to_jsonb('Arrivée approximative à Barcelone'::text)),
('tour_itinerary', '8f7a1202-25bc-4357-8ea7-747c87641a97'::uuid, 'fr', 'body', to_jsonb(''::text)),
('tour_itinerary', '8f7a1202-25bc-4357-8ea7-747c87641a97'::uuid, 'ca', 'title', to_jsonb('Arribada aproximada a Barcelona'::text)),
('tour_itinerary', '8f7a1202-25bc-4357-8ea7-747c87641a97'::uuid, 'ca', 'body', to_jsonb(''::text)),
('tour_itinerary', '8f7a1202-25bc-4357-8ea7-747c87641a97'::uuid, 'it', 'title', to_jsonb('Arrivo approssimativo a Barcellona'::text)),
('tour_itinerary', '8f7a1202-25bc-4357-8ea7-747c87641a97'::uuid, 'it', 'body', to_jsonb(''::text)),
('tour_faq', '3f666c88-6dd5-5bd5-9283-298a42a8e47c'::uuid, 'en', 'question', to_jsonb('Is the route difficult?'::text)),
('tour_faq', '3f666c88-6dd5-5bd5-9283-298a42a8e47c'::uuid, 'en', 'answer', to_jsonb('No, it''s easy: about 3 km with steps.'::text)),
('tour_faq', '3f666c88-6dd5-5bd5-9283-298a42a8e47c'::uuid, 'fr', 'question', to_jsonb('Le parcours est-il difficile ?'::text)),
('tour_faq', '3f666c88-6dd5-5bd5-9283-298a42a8e47c'::uuid, 'fr', 'answer', to_jsonb('Non, il est facile : environ 3 km avec des escaliers.'::text)),
('tour_faq', '3f666c88-6dd5-5bd5-9283-298a42a8e47c'::uuid, 'ca', 'question', to_jsonb('La ruta és difícil?'::text)),
('tour_faq', '3f666c88-6dd5-5bd5-9283-298a42a8e47c'::uuid, 'ca', 'answer', to_jsonb('No, és fàcil, uns 3 km amb escales.'::text)),
('tour_faq', '3f666c88-6dd5-5bd5-9283-298a42a8e47c'::uuid, 'it', 'question', to_jsonb('Il percorso è difficile?'::text)),
('tour_faq', '3f666c88-6dd5-5bd5-9283-298a42a8e47c'::uuid, 'it', 'answer', to_jsonb('No, è facile: circa 3 km con scale.'::text)),
('tour_faq', '8ef159b0-8b9a-5e95-9ae2-5afdc012b972'::uuid, 'en', 'question', to_jsonb('Can I swim?'::text)),
('tour_faq', '8ef159b0-8b9a-5e95-9ae2-5afdc012b972'::uuid, 'en', 'answer', to_jsonb('Yes, anyone who wants can swim in the river.'::text)),
('tour_faq', '8ef159b0-8b9a-5e95-9ae2-5afdc012b972'::uuid, 'fr', 'question', to_jsonb('Peut-on se baigner ?'::text)),
('tour_faq', '8ef159b0-8b9a-5e95-9ae2-5afdc012b972'::uuid, 'fr', 'answer', to_jsonb('Oui, ceux qui le souhaitent peuvent se baigner dans la rivière.'::text)),
('tour_faq', '8ef159b0-8b9a-5e95-9ae2-5afdc012b972'::uuid, 'ca', 'question', to_jsonb('Es pot banyar?'::text)),
('tour_faq', '8ef159b0-8b9a-5e95-9ae2-5afdc012b972'::uuid, 'ca', 'answer', to_jsonb('Sí, qui vulgui es pot banyar al riu.'::text)),
('tour_faq', '8ef159b0-8b9a-5e95-9ae2-5afdc012b972'::uuid, 'it', 'question', to_jsonb('Si può fare il bagno?'::text)),
('tour_faq', '8ef159b0-8b9a-5e95-9ae2-5afdc012b972'::uuid, 'it', 'answer', to_jsonb('Sì, chi vuole può fare il bagno nel fiume.'::text)),
('tour_faq', 'd9330770-b541-5143-b489-b064a0d82c15'::uuid, 'en', 'question', to_jsonb('How much is the entrance?'::text)),
('tour_faq', 'd9330770-b541-5143-b489-b064a0d82c15'::uuid, 'en', 'answer', to_jsonb('€5 in cash, paid on the day.'::text)),
('tour_faq', 'd9330770-b541-5143-b489-b064a0d82c15'::uuid, 'fr', 'question', to_jsonb('Combien coûte l''entrée ?'::text)),
('tour_faq', 'd9330770-b541-5143-b489-b064a0d82c15'::uuid, 'fr', 'answer', to_jsonb('5 € en espèces, à payer sur place.'::text)),
('tour_faq', 'd9330770-b541-5143-b489-b064a0d82c15'::uuid, 'ca', 'question', to_jsonb('Quant costa l''entrada?'::text)),
('tour_faq', 'd9330770-b541-5143-b489-b064a0d82c15'::uuid, 'ca', 'answer', to_jsonb('5 € en efectiu, es paga allà.'::text)),
('tour_faq', 'd9330770-b541-5143-b489-b064a0d82c15'::uuid, 'it', 'question', to_jsonb('Quanto costa l''ingresso?'::text)),
('tour_faq', 'd9330770-b541-5143-b489-b064a0d82c15'::uuid, 'it', 'answer', to_jsonb('5 € in contanti, si paga sul posto.'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'en', 'title', to_jsonb('Alquézar + River Vero Walkways'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'en', 'summary', to_jsonb('A medieval village, walkways over the River Vero canyon and a swim in the river, with coach and guide from Barcelona.'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'en', 'seo_title', to_jsonb('Day trip to Alquézar and the River Vero Walkways from Barcelona | Tripcelona'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'en', 'seo_description', to_jsonb('Day trip from Barcelona to Alquézar and the River Vero Walkways route, with coach and guide. Sunday 16 May 2027, €35 per person.'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'en', 'meeting_point', to_jsonb('Arc de Triomf, next to Estació del Nord (C/ d''Alí Bei 80, 08013 Barcelona), outside the station. Metro L1 Arc de Triomf. Please arrive 15 minutes early.'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'en', 'difficulty', to_jsonb('Easy'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'en', 'inclusions', '["Private coach return trip from Barcelona","Tripcelona guide all day","Assistance throughout the trip"]'::jsonb),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'en', 'exclusions', '["Walkways entrance (€5 in cash on the day)","Collegiate church (optional)","Food"]'::jsonb),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'en', 'packing_list', '["Comfortable shoes","Water","Cap","Swimsuit and towel"]'::jsonb),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'en', 'description', '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Alquézar, one of Spain''s most beautiful villages, sits on a rock in the Sierra de Guara (Huesca), crowned by its collegiate church and the remains of its castle."}]},{"type":"paragraph","content":[{"type":"text","text":"We walk the River Vero Walkways: footbridges and steps fixed to the canyon walls above turquoise water. Then you have free time for lunch, a walk around the village or a swim in the river."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Good to know"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"The Walkways entrance (€5) is paid in cash on the day."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"The route is easy: about 3 km with steps."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Bring comfortable shoes, water, a cap, a swimsuit and a towel."}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"The route"}]},{"type":"routeMap","attrs":{"title":"Alquézar → Pasarelas del río Vero","points":[{"lat":42.1714,"lng":0.023,"name":"Alquézar"},{"lat":42.1683,"lng":0.0268,"name":"Pasarelas del río Vero"}]}}]}'::jsonb),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'en', 'price_note', to_jsonb('Walkways entrance not included: €5 in cash, paid on the day.'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'fr', 'title', to_jsonb('Alquézar + Passerelles du río Vero'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'fr', 'summary', to_jsonb('Un village médiéval, des passerelles au-dessus du canyon du Vero et une baignade dans la rivière, avec autocar et guide depuis Barcelone.'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'fr', 'seo_title', to_jsonb('Excursion à Alquézar et aux Passerelles du Vero depuis Barcelone | Tripcelona'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'fr', 'seo_description', to_jsonb('Excursion d''une journée depuis Barcelone à Alquézar et sur les Passerelles du Vero, avec autocar et guide. Dimanche 16 mai 2027, 35 € par personne.'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'fr', 'meeting_point', to_jsonb('Arc de Triomf, à côté de l''Estació del Nord (C/ d''Alí Bei 80, 08013 Barcelone), à l''extérieur de la gare. Métro L1 Arc de Triomf. Arrivez 15 minutes avant.'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'fr', 'difficulty', to_jsonb('Facile'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'fr', 'inclusions', '["Autocar privé aller-retour depuis Barcelone","Guide Tripcelona toute la journée","Assistance pendant le voyage"]'::jsonb),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'fr', 'exclusions', '["Entrée des Passerelles (5 € en espèces le jour du voyage)","Collégiale (en option)","Repas"]'::jsonb),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'fr', 'packing_list', '["Chaussures confortables","Eau","Casquette","Maillot de bain et serviette"]'::jsonb),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'fr', 'description', '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Alquézar, l''un des plus beaux villages d''Espagne, se dresse sur un rocher dans la Sierra de Guara (Huesca), couronné par sa collégiale et les restes de son château."}]},{"type":"paragraph","content":[{"type":"text","text":"Nous parcourons les Passerelles du Vero : passerelles et escaliers fixés aux parois du canyon, au-dessus d''une eau turquoise. Ensuite, temps libre pour déjeuner, flâner dans le village ou se baigner dans la rivière."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Bon à savoir"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"L''entrée des Passerelles (5 €) se paie en espèces le jour du voyage."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Le parcours est facile : environ 3 km avec des escaliers."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Prévoyez des chaussures confortables, de l''eau, une casquette, un maillot de bain et une serviette."}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"L''itinéraire"}]},{"type":"routeMap","attrs":{"title":"Alquézar → Pasarelas del río Vero","points":[{"lat":42.1714,"lng":0.023,"name":"Alquézar"},{"lat":42.1683,"lng":0.0268,"name":"Pasarelas del río Vero"}]}}]}'::jsonb),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'fr', 'price_note', to_jsonb('Entrée des Passerelles non incluse : 5 € en espèces, à payer sur place le jour du voyage.'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'ca', 'title', to_jsonb('Alquézar + Passarel·les del riu Vero'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'ca', 'summary', to_jsonb('Poble medieval, passarel·les sobre el canyó del riu Vero i bany al riu, amb autocar i guia des de Barcelona.'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'ca', 'seo_title', to_jsonb('Excursió a Alquézar i les Passarel·les del riu Vero des de Barcelona | Tripcelona'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'ca', 'seo_description', to_jsonb('Excursió d''un dia des de Barcelona a Alquézar i la ruta de les Passarel·les del riu Vero, amb autocar i guia. Diumenge 16 de maig de 2027, 35 € per persona.'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'ca', 'meeting_point', to_jsonb('Arc de Triomf, al costat de l''Estació del Nord (C/ d''Alí Bei 80, 08013 Barcelona), fora de l''estació. Metro L1 Arc de Triomf. Arriba 15 minuts abans.'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'ca', 'difficulty', to_jsonb('Fàcil'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'ca', 'inclusions', '["Autocar privat d''anada i tornada des de Barcelona","Guia de Tripcelona tot el dia","Assistència durant el viatge"]'::jsonb),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'ca', 'exclusions', '["Entrada a les Passarel·les (5 € en efectiu el dia del viatge)","Col·legiata (opcional)","Menjar"]'::jsonb),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'ca', 'packing_list', '["Calçat còmode","Aigua","Gorra","Banyador i tovallola"]'::jsonb),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'ca', 'description', '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Alquézar, un dels pobles més bonics d''Espanya, s''alça sobre una roca a la Serra de Guara (Osca), coronat per la Col·legiata i les restes del castell."}]},{"type":"paragraph","content":[{"type":"text","text":"Fem la ruta de les Passarel·les del riu Vero: passarel·les i escales ancorades a les parets del canyó, sobre aigües turquesa. Després tens temps lliure per dinar, passejar pel poble o banyar-te al riu."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Bo de saber"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"L''entrada a les Passarel·les (5 €) es paga en efectiu el dia del viatge."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"La ruta és fàcil: uns 3 km amb escales."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Porta calçat còmode, aigua, gorra, banyador i tovallola."}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"La ruta"}]},{"type":"routeMap","attrs":{"title":"Alquézar → Pasarelas del río Vero","points":[{"lat":42.1714,"lng":0.023,"name":"Alquézar"},{"lat":42.1683,"lng":0.0268,"name":"Pasarelas del río Vero"}]}}]}'::jsonb),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'ca', 'price_note', to_jsonb('Entrada a les Passarel·les no inclosa: 5 € en efectiu, es paga allà el dia del viatge.'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'it', 'title', to_jsonb('Alquézar + Passerelle del fiume Vero'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'it', 'summary', to_jsonb('Un borgo medievale, passerelle sul canyon del fiume Vero e un bagno nel fiume, con pullman e guida da Barcellona.'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'it', 'seo_title', to_jsonb('Gita ad Alquézar e alle Passerelle del fiume Vero da Barcellona | Tripcelona'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'it', 'seo_description', to_jsonb('Gita di un giorno da Barcellona ad Alquézar e al percorso delle Passerelle del fiume Vero, con pullman e guida. Domenica 16 maggio 2027, 35 € a persona.'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'it', 'meeting_point', to_jsonb('Arc de Triomf, accanto all''Estació del Nord (C/ d''Alí Bei 80, 08013 Barcellona), fuori dalla stazione. Metro L1 Arc de Triomf. Arriva 15 minuti prima.'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'it', 'difficulty', to_jsonb('Facile'::text)),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'it', 'inclusions', '["Pullman privato andata e ritorno da Barcellona","Guida Tripcelona per tutta la giornata","Assistenza durante il viaggio"]'::jsonb),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'it', 'exclusions', '["Ingresso alle Passerelle (5 € in contanti il giorno del viaggio)","Collegiata (facoltativa)","Pranzo"]'::jsonb),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'it', 'packing_list', '["Scarpe comode","Acqua","Cappellino","Costume e asciugamano"]'::jsonb),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'it', 'description', '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Alquézar, uno dei borghi più belli di Spagna, sorge su una rupe nella Sierra de Guara (Huesca), coronato dalla Collegiata e dai resti del castello."}]},{"type":"paragraph","content":[{"type":"text","text":"Percorriamo le Passerelle del fiume Vero: passerelle e scale ancorate alle pareti del canyon, sopra acque turchesi. Poi hai tempo libero per pranzare, passeggiare nel borgo o fare il bagno nel fiume."}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Buono a sapersi"}]},{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"L''ingresso alle Passerelle (5 €) si paga in contanti il giorno del viaggio."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Il percorso è facile: circa 3 km con scale."}]}]},{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"Porta scarpe comode, acqua, cappellino, costume e asciugamano."}]}]}]},{"type":"heading","attrs":{"level":3},"content":[{"type":"text","text":"Il percorso"}]},{"type":"routeMap","attrs":{"title":"Alquézar → Pasarelas del río Vero","points":[{"lat":42.1714,"lng":0.023,"name":"Alquézar"},{"lat":42.1683,"lng":0.0268,"name":"Pasarelas del río Vero"}]}}]}'::jsonb),
('tour', '201a36a8-fbee-4737-b092-2e0dd669ce90'::uuid, 'it', 'price_note', to_jsonb('Ingresso alle Passerelle non incluso: 5 € in contanti, si paga sul posto il giorno del viaggio.'::text))
on conflict (entity, entity_id, locale, field) do update set value = excluded.value, updated_at = now();
commit;
