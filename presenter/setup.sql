-- MPH Presenter: Supabase setup
-- Paste all of this into Supabase, SQL Editor, New query, then press Run. Running it again is safe.
-- It creates: the table of your documents, a private storage folder for the files, and the private channel the remote uses.
-- Every rule below lets a signed in person see and change only their own things.

-- 1. Your documents
create table if not exists public.pr_docs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null default 'Untitled',
  kind text not null default 'html' check (kind in ('html', 'deck', 'pdf')),
  path text not null,
  size bigint not null default 0,
  slides int not null default 0,
  notes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  opened_at timestamptz
);
create index if not exists pr_docs_user on public.pr_docs (user_id, opened_at desc);
alter table public.pr_docs enable row level security;

drop policy if exists "pr_docs read own" on public.pr_docs;
drop policy if exists "pr_docs add own" on public.pr_docs;
drop policy if exists "pr_docs change own" on public.pr_docs;
drop policy if exists "pr_docs delete own" on public.pr_docs;
create policy "pr_docs read own" on public.pr_docs for select to authenticated using (user_id = (select auth.uid()));
create policy "pr_docs add own" on public.pr_docs for insert to authenticated with check (user_id = (select auth.uid()));
create policy "pr_docs change own" on public.pr_docs for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "pr_docs delete own" on public.pr_docs for delete to authenticated using (user_id = (select auth.uid()));

-- 2. The files: a private bucket, each person has a folder named after their account id
insert into storage.buckets (id, name, public, file_size_limit)
values ('presenter', 'presenter', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

drop policy if exists "presenter files read own" on storage.objects;
drop policy if exists "presenter files add own" on storage.objects;
drop policy if exists "presenter files change own" on storage.objects;
drop policy if exists "presenter files delete own" on storage.objects;
create policy "presenter files read own" on storage.objects for select to authenticated using (bucket_id = 'presenter' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "presenter files add own" on storage.objects for insert to authenticated with check (bucket_id = 'presenter' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "presenter files change own" on storage.objects for update to authenticated using (bucket_id = 'presenter' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "presenter files delete own" on storage.objects for delete to authenticated using (bucket_id = 'presenter' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 3. The remote: a private Realtime channel per person, named mphp-<account id>
drop policy if exists "presenter remote listen" on realtime.messages;
drop policy if exists "presenter remote send" on realtime.messages;
create policy "presenter remote listen" on realtime.messages for select to authenticated using ((select realtime.topic()) = 'mphp-' || (select auth.uid())::text);
create policy "presenter remote send" on realtime.messages for insert to authenticated with check ((select realtime.topic()) = 'mphp-' || (select auth.uid())::text);

-- Done. You should see "Success. No rows returned".
