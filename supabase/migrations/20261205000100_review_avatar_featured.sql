-- Google reviews: reviewer photo + "featured" flag for the three cards shown above the slider.
alter table public.reviews add column if not exists avatar_url text;
alter table public.reviews add column if not exists featured boolean not null default false;
