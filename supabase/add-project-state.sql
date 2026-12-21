-- Adds the state each project is located in. Run once in the Supabase SQL
-- Editor; running it again changes nothing. Existing rows get the default.
alter table public.projects add column if not exists state text default 'Uttar Pradesh';

-- Lets the API see the new column straight away.
notify pgrst, 'reload schema';
