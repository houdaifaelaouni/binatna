-- Review requests: the day after a trip, paid bookings get one email with the Google
-- review link set in Ajustes (settings key review_url).

alter table public.booking_emails drop constraint if exists booking_emails_kind_check;
alter table public.booking_emails add constraint booking_emails_kind_check
  check (kind in ('confirmation', 'owner_alert', 'payment_failed', 'payment_request',
                  'cancellation', 'ticket', 'review_request'));

-- 09:00 UTC = 10:00 in Madrid in winter, after travellers are home and rested.
select cron.unschedule('resenas-daily')
where exists (select 1 from cron.job where jobname = 'resenas-daily');

select cron.schedule(
  'resenas-daily',
  '0 9 * * *',
  $$
  select net.http_get(
    url := 'https://binatnaa.com/api/cron/resenas',
    headers := jsonb_build_object('Authorization', 'Bearer ' || public.app_secret('CRON_SECRET'))
  )
  $$
);
