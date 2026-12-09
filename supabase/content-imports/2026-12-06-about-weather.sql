-- 2026-12-06: owner copy for About meta, weather-cancellation Q&A (FAQ + refund policy page).
-- Applied in production by Claude via the Supabase connector. Idempotent except the page insert (guarded).
begin;

-- 1) About page meta description (es + translations)
update public.pages set seo_description =
  'Excursiones de un día en grupo desde Barcelona por los rincones más bonitos de Cataluña. Guía, transporte y el mejor precio.',
  updated_at = now()
where slug = 'sobre-nosotros';

insert into public.content_translations (entity, entity_id, locale, field, value)
select 'page', p.id, v.locale, 'seo_description', to_jsonb(v.txt)
from public.pages p,
(values
  ('en', 'Group day trips from Barcelona to the most beautiful corners of Catalonia. Guide, transport and the best price.'),
  ('fr', 'Excursions d''une journée en groupe depuis Barcelone vers les plus beaux coins de Catalogne. Guide, transport et le meilleur prix.'),
  ('ca', 'Excursions d''un dia en grup des de Barcelona pels racons més bonics de Catalunya. Guia, transport i el millor preu.'),
  ('it', 'Gite di un giorno in gruppo da Barcellona negli angoli più belli della Catalogna. Guida, trasporto e il miglior prezzo.')
) as v(locale, txt)
where p.slug = 'sobre-nosotros'
on conflict (entity, entity_id, locale, field) do update set value = excluded.value, updated_at = now();

-- 2) FAQ: the existing weather question is replaced by the owner's text (no duplicate)
update public.faqs set
  question = '¿Se cancela la excursión por mal tiempo?',
  answer = E'No. Nuestras excursiones se realizan con cualquier tiempo. Los fenómenos meteorológicos y naturales (lluvia, nieve, viento, frío, calor, niebla, tormentas, etc.) no son motivo de cancelación y no dan derecho a reembolso. Te recomendamos consultar la previsión y venir preparado.\n\nSolo cancelaremos si las autoridades lo prohíben o si existe un riesgo real para la seguridad del grupo (por ejemplo, una alerta roja o carreteras cortadas). En ese caso, te ofreceremos cambiar de fecha o el reembolso.',
  updated_at = now()
where id = 'f8ba5998-db46-4087-b958-be859f5ff283';

insert into public.content_translations (entity, entity_id, locale, field, value)
select 'faq', 'f8ba5998-db46-4087-b958-be859f5ff283'::uuid, v.locale, v.field, to_jsonb(v.txt)
from (values
  ('en','question','Is the trip cancelled because of bad weather?'),
  ('en','answer',E'No. Our trips go ahead in any weather. Weather and natural phenomena (rain, snow, wind, cold, heat, fog, storms, etc.) are not a reason for cancellation and do not give the right to a refund. We recommend checking the forecast and coming prepared.\n\nWe will only cancel if the authorities forbid it or if there is a real risk to the group''s safety (for example, a red alert or closed roads). In that case, we will offer you a change of date or a refund.'),
  ('fr','question','L''excursion est-elle annulée en cas de mauvais temps ?'),
  ('fr','answer',E'Non. Nos excursions ont lieu par tous les temps. Les phénomènes météorologiques et naturels (pluie, neige, vent, froid, chaleur, brouillard, orages, etc.) ne sont pas un motif d''annulation et ne donnent pas droit à un remboursement. Nous vous conseillons de consulter la météo et de venir bien équipé.\n\nNous n''annulerons que si les autorités l''interdisent ou s''il existe un risque réel pour la sécurité du groupe (par exemple, une alerte rouge ou des routes coupées). Dans ce cas, nous vous proposerons un changement de date ou le remboursement.'),
  ('ca','question','S''anul·la l''excursió per mal temps?'),
  ('ca','answer',E'No. Les nostres excursions es fan amb qualsevol temps. Els fenòmens meteorològics i naturals (pluja, neu, vent, fred, calor, boira, tempestes, etc.) no són motiu de cancel·lació i no donen dret a reemborsament. Et recomanem consultar la previsió i venir preparat.\n\nNomés cancel·larem si les autoritats ho prohibeixen o si hi ha un risc real per a la seguretat del grup (per exemple, una alerta vermella o carreteres tallades). En aquest cas, t''oferirem canviar de data o el reemborsament.'),
  ('it','question','L''escursione viene cancellata in caso di maltempo?'),
  ('it','answer',E'No. Le nostre escursioni si svolgono con qualsiasi tempo. I fenomeni meteorologici e naturali (pioggia, neve, vento, freddo, caldo, nebbia, temporali, ecc.) non sono motivo di cancellazione e non danno diritto a rimborso. Ti consigliamo di controllare le previsioni e di venire preparato.\n\nCancelleremo solo se le autorità lo vietano o se esiste un rischio reale per la sicurezza del gruppo (ad esempio, un''allerta rossa o strade chiuse). In tal caso, ti offriremo un cambio di data o il rimborso.')
) as v(locale, field, txt)
on conflict (entity, entity_id, locale, field) do update set value = excluded.value, updated_at = now();

-- 3) Refund policy page: drop "por mal tiempo" from section 4 and add the weather Q&A after it
update public.pages set
  content = jsonb_insert(
    jsonb_set(
      jsonb_set(content, '{content,2,content,0,text}', '"Última actualización: 6 de diciembre de 2026"'),
      '{content,11,content,0,text}',
      to_jsonb('Si cancelamos una excursión por motivos de seguridad o por no alcanzar el mínimo de participantes, puedes elegir entre una nueva fecha o la devolución del 100% del importe.'::text)
    ),
    '{content,11}',
    jsonb_build_object('type','heading','attrs',jsonb_build_object('level',4),'content',jsonb_build_array(jsonb_build_object('type','text','text','¿Se cancela la excursión por mal tiempo?','marks',jsonb_build_array(jsonb_build_object('type','bold')))))
    , true),
  updated_at = now()
where slug = 'politica-de-devoluciones' and content::text not like '%¿Se cancela la excursión por mal tiempo?%';

update public.pages set
  content = jsonb_insert(
    jsonb_insert(content, '{content,12}',
      jsonb_build_object('type','paragraph','content',jsonb_build_array(jsonb_build_object('type','text','text','No. Nuestras excursiones se realizan con cualquier tiempo. Los fenómenos meteorológicos y naturales (lluvia, nieve, viento, frío, calor, niebla, tormentas, etc.) no son motivo de cancelación y no dan derecho a reembolso. Te recomendamos consultar la previsión y venir preparado.'))), true),
    '{content,13}',
    jsonb_build_object('type','paragraph','content',jsonb_build_array(jsonb_build_object('type','text','text','Solo cancelaremos si las autoridades lo prohíben o si existe un riesgo real para la seguridad del grupo (por ejemplo, una alerta roja o carreteras cortadas). En ese caso, te ofreceremos cambiar de fecha o el reembolso.'))), true)
where slug = 'politica-de-devoluciones'
  and content->'content'->12->'content'->0->>'text' = '¿Se cancela la excursión por mal tiempo?'
  and content::text not like '%Nuestras excursiones se realizan con cualquier tiempo%';

commit;
