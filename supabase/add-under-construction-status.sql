-- Allows the project status "under-construction". "ongoing" stays allowed
-- (same stage, older rows). Run once in the Supabase SQL Editor; running it
-- again changes nothing.

-- Drops the current status check, whatever name it was given.
do $$
declare c text;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.projects'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.projects drop constraint %I', c);
  end loop;
end $$;

alter table public.projects add constraint projects_status_check
  check (status in ('upcoming', 'under-construction', 'ongoing', 'completed', 'ready-to-move'));
