-- Public bucket that mirrors CMS uploads so images survive redeployments.
-- Only needed when the server runs WITHOUT SUPABASE_SERVICE_ROLE_KEY
-- (with it, the app creates the bucket itself).
insert into storage.buckets (id, name, public)
values ('uploads', 'uploads', true)
on conflict (id) do nothing;

drop policy if exists "uploads public read" on storage.objects;
create policy "uploads public read" on storage.objects
  for select using (bucket_id = 'uploads');

drop policy if exists "uploads server write" on storage.objects;
create policy "uploads server write" on storage.objects
  for insert with check (bucket_id = 'uploads');

drop policy if exists "uploads server update" on storage.objects;
create policy "uploads server update" on storage.objects
  for update using (bucket_id = 'uploads');

drop policy if exists "uploads server delete" on storage.objects;
create policy "uploads server delete" on storage.objects
  for delete using (bucket_id = 'uploads');
