-- Team access: per-person admin areas (same model as Tripcelona).
--
-- profiles.admin_access = list of admin areas (sidebar pages) a team member
-- may open. NULL keeps the old "editor" behaviour, so existing accounts do
-- not change. Owners always pass. Payment keys, team, settings and the
-- finance dashboard stay owner-only: those areas are never checked here.
--
-- Only ALTER POLICY / CREATE: no policy or function is dropped.

alter table public.profiles
  add column if not exists admin_access text[],
  add column if not exists team_title text;

alter table public.profiles
  add constraint profiles_team_title_check
  check (team_title is null or team_title in ('marketing', 'atencion', 'operaciones', 'contenido', 'personalizado'));

-- Owner, or a team member whose admin_access includes one of the areas.
create or replace function public.has_admin_access(variadic areas text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.role = 'owner'
            or (p.role = 'editor' and p.admin_access is not null and p.admin_access && areas)
       from public.profiles p
      where p.id = (select auth.uid())),
    false);
$$;

-- Same, but an editor without an area list (old account) keeps today's
-- "any staff" access. Used where the policy used to be is_staff().
create or replace function public.has_admin_access_or_legacy(variadic areas text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.role = 'owner'
            or (p.role = 'editor' and (p.admin_access is null or p.admin_access && areas))
       from public.profiles p
      where p.id = (select auth.uid())),
    false);
$$;

revoke execute on function public.has_admin_access(text[]) from public, anon;
revoke execute on function public.has_admin_access_or_legacy(text[]) from public, anon;
grant execute on function public.has_admin_access(text[]) to authenticated;
grant execute on function public.has_admin_access_or_legacy(text[]) to authenticated;

-- Equipo page list (owner only).
create or replace function public.team_members()
returns table (
  id uuid,
  email text,
  full_name text,
  role public.staff_role,
  team_title text,
  admin_access text[],
  last_sign_in_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select u.id, u.email::text, p.full_name, p.role, p.team_title, p.admin_access, u.last_sign_in_at
    from public.profiles p
    join auth.users u on u.id = p.id
   where public.is_owner() and p.role is not null
   order by p.role, u.email;
$$;
revoke execute on function public.team_members() from public, anon;
grant execute on function public.team_members() to authenticated;

-- ---------------------------------------------------------------- policies
-- Was is_staff(): legacy editors keep access, team members by area.
alter policy "staff manage tours" on public.tours
  using ((select public.has_admin_access_or_legacy('excursiones')))
  with check ((select public.has_admin_access_or_legacy('excursiones')));
alter policy "staff manage tour_images" on public.tour_images
  using ((select public.has_admin_access_or_legacy('excursiones')))
  with check ((select public.has_admin_access_or_legacy('excursiones')));
alter policy "staff manage tour_itinerary" on public.tour_itinerary
  using ((select public.has_admin_access_or_legacy('excursiones')))
  with check ((select public.has_admin_access_or_legacy('excursiones')));
alter policy "staff manage tour_faqs" on public.tour_faqs
  using ((select public.has_admin_access_or_legacy('excursiones')))
  with check ((select public.has_admin_access_or_legacy('excursiones')));
alter policy "staff manage events" on public.events
  using ((select public.has_admin_access_or_legacy('excursiones', 'landings')))
  with check ((select public.has_admin_access_or_legacy('excursiones', 'landings')));
alter policy "staff manage faqs" on public.faqs
  using ((select public.has_admin_access_or_legacy('faqs')))
  with check ((select public.has_admin_access_or_legacy('faqs')));
alter policy "staff manage landing pages" on public.landing_pages
  using ((select public.has_admin_access_or_legacy('landings')))
  with check ((select public.has_admin_access_or_legacy('landings')));
alter policy "staff manage pages" on public.pages
  using ((select public.has_admin_access_or_legacy('paginas')))
  with check ((select public.has_admin_access_or_legacy('paginas')));
alter policy "staff manage posts" on public.posts
  using ((select public.has_admin_access_or_legacy('blog')))
  with check ((select public.has_admin_access_or_legacy('blog')));
alter policy "staff manage reviews" on public.reviews
  using ((select public.has_admin_access_or_legacy('opiniones')))
  with check ((select public.has_admin_access_or_legacy('opiniones')));
alter policy "staff manage translations" on public.content_translations
  using ((select public.has_admin_access_or_legacy('traducciones', 'excursiones', 'blog', 'paginas', 'faqs', 'landings', 'opiniones')))
  with check ((select public.has_admin_access_or_legacy('traducciones', 'excursiones', 'blog', 'paginas', 'faqs', 'landings', 'opiniones')));
alter policy "staff manage media" on public.media
  using ((select public.has_admin_access_or_legacy('medios', 'excursiones', 'blog', 'paginas', 'landings', 'inicio', 'opiniones')))
  with check ((select public.has_admin_access_or_legacy('medios', 'excursiones', 'blog', 'paginas', 'landings', 'inicio', 'opiniones')));
alter policy "staff read redirects" on public.redirects
  using ((select public.has_admin_access_or_legacy('redirecciones')));
alter policy "staff read departures" on public.tour_departures
  using ((select public.has_admin_access_or_legacy('salidas', 'excursiones', 'reservas', 'solicitudes')));
alter policy "staff update media bucket" on storage.objects
  using (bucket_id = 'media' and (select public.has_admin_access_or_legacy('medios', 'excursiones', 'blog', 'paginas', 'landings', 'inicio', 'opiniones')))
  with check (bucket_id = 'media' and (select public.has_admin_access_or_legacy('medios', 'excursiones', 'blog', 'paginas', 'landings', 'inicio', 'opiniones')));
alter policy "staff write media bucket" on storage.objects
  with check (bucket_id = 'media' and (select public.has_admin_access_or_legacy('medios', 'excursiones', 'blog', 'paginas', 'landings', 'inicio', 'opiniones')));

-- Draft tours must stay visible to the areas that list them.
create policy "team reads tours" on public.tours
  for select to authenticated
  using ((select public.has_admin_access('salidas', 'reservas', 'solicitudes', 'landings')));

-- Was is_owner(): owners as before, plus team members with the area.
alter policy "owner manages bookings" on public.bookings
  using ((select public.has_admin_access('reservas')))
  with check ((select public.has_admin_access('reservas')));
alter policy "owner manages booking_travellers" on public.booking_travellers
  using ((select public.has_admin_access('reservas')))
  with check ((select public.has_admin_access('reservas')));
alter policy "owner reads booking emails" on public.booking_emails
  using ((select public.has_admin_access('reservas')));
alter policy "owner reads payments" on public.payments
  using ((select public.has_admin_access('reservas')));
alter policy "owner reads seat holds" on public.seat_holds
  using ((select public.has_admin_access('reservas', 'salidas')));
alter policy "owner manages tour_requests" on public.tour_requests
  using ((select public.has_admin_access('solicitudes')))
  with check ((select public.has_admin_access('solicitudes')));
alter policy "owner reads leads" on public.leads
  using ((select public.has_admin_access('solicitudes')));
alter policy "owner updates leads" on public.leads
  using ((select public.has_admin_access('solicitudes')))
  with check ((select public.has_admin_access('solicitudes')));
alter policy "owner reads audit log" on public.audit_log
  using ((select public.has_admin_access('actividad')));
alter policy "owner writes tour_departures" on public.tour_departures
  with check ((select public.has_admin_access('salidas')));
alter policy "owner updates tour_departures" on public.tour_departures
  using ((select public.has_admin_access('salidas')))
  with check ((select public.has_admin_access('salidas')));
alter policy "owner deletes tour_departures" on public.tour_departures
  using ((select public.has_admin_access('salidas')));
alter policy "owner writes redirects" on public.redirects
  with check ((select public.has_admin_access('redirecciones')));
alter policy "owner updates redirects" on public.redirects
  using ((select public.has_admin_access('redirecciones')))
  with check ((select public.has_admin_access('redirecciones')));
alter policy "owner deletes redirects" on public.redirects
  using ((select public.has_admin_access('redirecciones')));
alter policy "only owner deletes media" on public.media
  using ((select public.has_admin_access('medios')));
alter policy "owner deletes media bucket" on storage.objects
  using (bucket_id = 'media' and (select public.has_admin_access('medios')));

-- Settings rows: owner for everything; a team member only for the rows of
-- its own pages (home, menu/footer, tracking, alert rules).
alter policy "owner writes settings" on public.settings
  with check (
    (select public.is_owner())
    or (key = 'home_content' and (select public.has_admin_access('inicio')))
    or (key in ('nav_primary', 'nav_footer') and (select public.has_admin_access('navegacion')))
    or (key = 'tracking' and (select public.has_admin_access('integraciones')))
    or (key = 'alert_rules' and (select public.has_admin_access('avisos')))
  );
alter policy "owner updates settings" on public.settings
  using (
    (select public.is_owner())
    or (key = 'home_content' and (select public.has_admin_access('inicio')))
    or (key in ('nav_primary', 'nav_footer') and (select public.has_admin_access('navegacion')))
    or (key = 'tracking' and (select public.has_admin_access('integraciones')))
    or (key = 'alert_rules' and (select public.has_admin_access('avisos')))
  )
  with check (
    (select public.is_owner())
    or (key = 'home_content' and (select public.has_admin_access('inicio')))
    or (key in ('nav_primary', 'nav_footer') and (select public.has_admin_access('navegacion')))
    or (key = 'tracking' and (select public.has_admin_access('integraciones')))
    or (key = 'alert_rules' and (select public.has_admin_access('avisos')))
  );
alter policy "owner deletes settings" on public.settings
  using (
    (select public.is_owner())
    or (key = 'home_content' and (select public.has_admin_access('inicio')))
    or (key in ('nav_primary', 'nav_footer') and (select public.has_admin_access('navegacion')))
  );
