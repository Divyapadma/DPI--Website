-- Optional FAQs per project, edited in admin: [{ "question": "...", "answer": "..." }, ...].
-- Additive only: nullable, no default, existing rows untouched.
-- Run once in the Supabase SQL Editor; running it again changes nothing.
alter table public.projects add column if not exists faqs jsonb;

-- Lets the API see the new column straight away.
notify pgrst, 'reload schema';
