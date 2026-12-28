-- Piarulli Life: private owner-scoped entries and recordings.
-- This migration is additive and leaves all existing Bible content untouched.
create table if not exists public.life_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('habit','goal','note','journal','voice')),
  title text not null default '' check (char_length(title) <= 180),
  body text not null default '' check (octet_length(body) <= 1048576),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);
create index if not exists life_entries_user_updated_idx on public.life_entries(user_id, updated_at desc);
create index if not exists life_entries_active_kind_idx on public.life_entries(user_id,kind) where archived_at is null;
alter table public.life_entries enable row level security;
revoke all on public.life_entries from anon;
grant select,insert,update on public.life_entries to authenticated;
create policy "life owner reads" on public.life_entries for select to authenticated using ((select auth.uid())=user_id);
create policy "life owner creates" on public.life_entries for insert to authenticated with check ((select auth.uid())=user_id);
create policy "life owner updates" on public.life_entries for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);

-- Voice files are private. The first object-path segment must be the owner UUID.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('life-voice','life-voice',false,20971520,array['audio/mp4','audio/x-m4a','audio/webm','audio/ogg','audio/wav','audio/mpeg'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy "life voice owner reads" on storage.objects for select to authenticated
using (bucket_id='life-voice' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "life voice owner uploads" on storage.objects for insert to authenticated
with check (bucket_id='life-voice' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "life voice owner updates" on storage.objects for update to authenticated
using (bucket_id='life-voice' and (storage.foldername(name))[1]=(select auth.uid())::text)
with check (bucket_id='life-voice' and (storage.foldername(name))[1]=(select auth.uid())::text);
