-- Phase 2 (v1.5.0) Migration:
-- 1. Standardize role hierarchy: student -> moderator -> admin
-- 2. Add private.is_moderator_or_admin() and private.get_my_role() helpers (non-exposed schema)
-- 3. Allow students to safely update their own specialization/level without changing role (no recursion)
-- 4. Grant moderators permission to review/edit/approve/reject resources, preview pending files,
--    auto-publish their own uploads, and moderate/delete abusive comments (while keeping user/filière/permanent-delete admin-only)

-- 1. Migrate any legacy 'teacher' role to 'moderator' and update CHECK constraint
update public.profiles set role = 'moderator' where role = 'teacher';

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('student', 'moderator', 'admin'));

-- 2. Private role helper functions (never exposed via PostgREST /rpc)
create or replace function private.is_moderator_or_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role in ('moderator', 'admin')
  );
$$;

revoke all on function private.is_moderator_or_admin() from public;
grant execute on function private.is_moderator_or_admin() to anon, authenticated;

create or replace function private.get_my_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles
  where id = (select auth.uid());
$$;

revoke all on function private.get_my_role() from public;
grant execute on function private.get_my_role() to authenticated;

-- 3. Profiles UPDATE policy: Admins can update anyone; users can update their own specialization/level without escalating role
drop policy if exists "Admins update profiles" on public.profiles;
drop policy if exists "Admins or self update profile safely" on public.profiles;

create policy "Admins or self update profile safely" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()))
  with check (
    (select private.is_admin())
    or (id = (select auth.uid()) and role = (select private.get_my_role()))
  );

-- 4. Resources RLS: moderators + admins can read all, auto-publish, and update (approve/reject/edit); permanent delete stays admin-only
drop policy if exists "Anyone can read approved resources" on public.resources;
drop policy if exists "Signed in users or admins insert resources" on public.resources;
drop policy if exists "Admins update resources" on public.resources;

create policy "Anyone can read approved resources" on public.resources
  for select to anon, authenticated using (
    status = 'approved'
    or uploader_id = (select auth.uid())
    or (select private.is_moderator_or_admin())
  );

create policy "Signed in users or staff insert resources" on public.resources
  for insert to authenticated with check (
    (uploader_id = (select auth.uid()) and status = 'pending' and reviewed_by is null and reviewed_at is null)
    or (select private.is_moderator_or_admin())
  );

create policy "Staff update resources" on public.resources
  for update to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));

-- 5. Comments RLS: users can delete own comments; moderators + admins can edit/delete any comment
drop policy if exists "Signed in users add comments as themselves" on public.comments;
drop policy if exists "Admins update comments" on public.comments;
drop policy if exists "Admins delete comments" on public.comments;
drop policy if exists "Authors or staff delete comments" on public.comments;

create policy "Signed in users add comments as themselves" on public.comments
  for insert to authenticated with check (
    user_id = (select auth.uid()) or (select private.is_moderator_or_admin())
  );

create policy "Staff update comments" on public.comments
  for update to authenticated
  using ((select private.is_moderator_or_admin()))
  with check ((select private.is_moderator_or_admin()));

create policy "Authors or staff delete comments" on public.comments
  for delete to authenticated using (
    user_id = (select auth.uid()) or (select private.is_moderator_or_admin())
  );

-- 6. Storage SELECT: moderators + admins can preview pending uploaded files
drop policy if exists "Users read approved resource files and admins read all" on storage.objects;

create policy "Users read approved resource files and staff read all" on storage.objects
  for select to anon, authenticated using (
    bucket_id = 'unishare-resources' and (
      exists (select 1 from public.resources r where r.file_path = name and r.status = 'approved')
      or exists (select 1 from public.resources r where r.file_path = name and r.uploader_id = (select auth.uid()))
      or (select private.is_moderator_or_admin())
    )
  );
