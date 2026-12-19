-- The apex domain redirects to www, and the Authorization header is dropped on
-- that hop, so both daily runs answered 401. Call the www address directly.
select cron.schedule(
  'avisos-daily',
  '0 7 * * *',
  $$
  select net.http_get(
    url := 'https://www.binatnaa.com/api/cron/avisos',
    headers := jsonb_build_object('Authorization', 'Bearer ' || public.app_secret('CRON_SECRET'))
  )
  $$
);

select cron.schedule(
  'resenas-daily',
  '0 9 * * *',
  $$
  select net.http_get(
    url := 'https://www.binatnaa.com/api/cron/resenas',
    headers := jsonb_build_object('Authorization', 'Bearer ' || public.app_secret('CRON_SECRET'))
  )
  $$
);
