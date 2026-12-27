-- Optional SEO fields edited in admin: per project, and for the homepage in
-- Site Settings. Additive only: nullable, no default, existing rows untouched.
-- Run once in the Supabase SQL Editor; running it again changes nothing.
alter table public.projects add column if not exists seo_title text;
alter table public.projects add column if not exists seo_description text;
alter table public.site_settings add column if not exists home_seo_title text;
alter table public.site_settings add column if not exists home_seo_description text;

-- Lets the API see the new columns straight away.
notify pgrst, 'reload schema';
