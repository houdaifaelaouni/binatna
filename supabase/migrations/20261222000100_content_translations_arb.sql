-- Standard Arabic (/arb) next to Moroccan Darija (/ar), owner 2026-12-22.
-- "arb" rows hold the Modern Standard Arabic texts; pages fall back to "ar".
alter table public.content_translations drop constraint content_translations_locale_check;
alter table public.content_translations
  add constraint content_translations_locale_check check (locale in ('ar', 'arb', 'fr', 'en'));
