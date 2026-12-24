-- "Pasajeros" area: a team member who only SEES the trips board, each trip's
-- passenger list and the ticket / guide PDFs. Read-only: new SELECT policies,
-- existing ones widened with ALTER POLICY (never DROP).

create policy "team reads bookings" on public.bookings
  for select to authenticated
  using ((select public.has_admin_access('pasajeros')));

create policy "team reads booking_travellers" on public.booking_travellers
  for select to authenticated
  using ((select public.has_admin_access('pasajeros')));

alter policy "staff read departures" on public.tour_departures
  using ((select public.has_admin_access_or_legacy('salidas', 'excursiones', 'reservas', 'solicitudes', 'pasajeros')));

alter policy "team reads tours" on public.tours
  using ((select public.has_admin_access('salidas', 'reservas', 'solicitudes', 'landings', 'pasajeros')));
