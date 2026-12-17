-- ============================================================================================
-- INITIAL SETUP ONLY. Run this ONCE, in a NEW, EMPTY Supabase project, the first time you set up sync.
-- DO NOT run it against a project that FORGE 300 already uses. Upgrades (v1.2, v1.3, v1.4, v1.4.1)
-- need NO database, policy or storage changes. Re-running it drops and re-creates your security
-- policies and resets the photos bucket to private. It does not delete records, but it is unnecessary
-- and would overwrite any policy changes you made yourself.
-- ============================================================================================
-- FORGE 300 — Supabase schema. (New projects only:) paste this whole file into Supabase → SQL Editor → New query → Run.
-- Creates one private table for all your entries and one private photo bucket.
-- Row Level Security means only the signed-in owner can ever read or write their rows/photos.

create table if not exists public.records (
  user_id           uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  id                text        not null,
  kind              text        not null,
  date              text,
  data              jsonb       not null default '{}'::jsonb,
  updated_at        timestamptz not null default now(),   -- set by the device that edited it
  deleted           boolean     not null default false,
  server_updated_at timestamptz not null default now(),   -- set by the server, used as sync cursor
  primary key (user_id, id)
);

create index if not exists records_sync_idx on public.records (user_id, server_updated_at);

create or replace function public.touch_server_updated_at() returns trigger
language plpgsql as $$
begin
  new.server_updated_at := clock_timestamp();
  return new;
end $$;

drop trigger if exists records_touch on public.records;
create trigger records_touch before insert or update on public.records
for each row execute function public.touch_server_updated_at();

alter table public.records enable row level security;

drop policy if exists "own rows select" on public.records;
drop policy if exists "own rows insert" on public.records;
drop policy if exists "own rows update" on public.records;
drop policy if exists "own rows delete" on public.records;
create policy "own rows select" on public.records for select using (auth.uid() = user_id);
create policy "own rows insert" on public.records for insert with check (auth.uid() = user_id);
create policy "own rows update" on public.records for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rows delete" on public.records for delete using (auth.uid() = user_id);

-- Private photo bucket (never public)
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do update set public = false;

drop policy if exists "own photos read"   on storage.objects;
drop policy if exists "own photos insert" on storage.objects;
drop policy if exists "own photos update" on storage.objects;
drop policy if exists "own photos delete" on storage.objects;
create policy "own photos read"   on storage.objects for select using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos insert" on storage.objects for insert with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos update" on storage.objects for update using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own photos delete" on storage.objects for delete using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
