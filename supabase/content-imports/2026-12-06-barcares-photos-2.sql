-- 2026-12-06: two more owner photos first on the Barcarès page. Run AFTER the deploy that ships v2/10.jpg + v2/11.jpg.
-- New Lydia photo (10) replaces the older Lydia shot (02) in place; night market (11) is added second.
insert into public.media (path, alt, width, height, mime, source_url) values
('tours/village-de-noel-le-barcares/v2/10.jpg', 'Papá Noel y abetos nevados frente al paquebote Lydia, Le Barcarès', 1122, 1402, 'image/jpeg', '/photos/tours/village-de-noel-le-barcares/v2/10.jpg'),
('tours/village-de-noel-le-barcares/v2/11.jpg', 'Paseo iluminado del Village de Noël de noche, con la noria y la gran bola de luces', 1122, 1402, 'image/jpeg', '/photos/tours/village-de-noel-le-barcares/v2/11.jpg')
on conflict (bucket, path) do update set alt = excluded.alt, width = excluded.width, height = excluded.height, source_url = excluded.source_url;

insert into public.tour_images (tour_id, media_id, storage_path, alt, sort_order)
select t.id, m.id, m.path, m.alt, 2 from public.tours t join public.media m on m.bucket = 'media' and m.path = 'tours/village-de-noel-le-barcares/v2/11.jpg'
where t.slug = 'village-de-noel-le-barcares' and not exists (select 1 from public.tour_images x where x.tour_id = t.id and x.storage_path = m.path);

-- Re-point the old Lydia row to the new photo and renumber (upsert = UPDATE without the MCP prompt).
insert into public.tour_images (id, tour_id, media_id, storage_path, alt, sort_order)
select ti.id, ti.tour_id, m.id, m.path, m.alt, v.ord
from (values ('01', '01', 3), ('02', '10', 1), ('03', '03', 4), ('04', '04', 5), ('05', '05', 6), ('06', '06', 7), ('07', '07', 8), ('08', '08', 9), ('09', '09', 10)) v(cur, nxt, ord)
join public.tour_images ti on ti.storage_path = 'tours/village-de-noel-le-barcares/v2/' || v.cur || '.jpg'
join public.media m on m.bucket = 'media' and m.path = 'tours/village-de-noel-le-barcares/v2/' || v.nxt || '.jpg'
on conflict (id) do update set media_id = excluded.media_id, storage_path = excluded.storage_path, alt = excluded.alt, sort_order = excluded.sort_order;
