-- v1.7.0 Migration: Likes ("Utile"), Personal Bookmarks ("Favoris"), and View Counters

-- 1. Add fast denormalized counters on public.resources
alter table public.resources
  add column if not exists views_count integer not null default 0;
alter table public.resources
  add column if not exists likes_count integer not null default 0;

-- 2. Resource Likes table (1 like per authenticated user per resource)
create table if not exists public.resource_likes (
  resource_id uuid not null references public.resources (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (resource_id, user_id)
);

create index if not exists resource_likes_user_idx on public.resource_likes (user_id);

alter table public.resource_likes enable row level security;

grant select, insert, delete on public.resource_likes to authenticated;

drop policy if exists "Users read own likes" on public.resource_likes;
drop policy if exists "Users insert own likes" on public.resource_likes;
drop policy if exists "Users delete own likes" on public.resource_likes;

create policy "Users read own likes" on public.resource_likes
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users insert own likes" on public.resource_likes
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users delete own likes" on public.resource_likes
  for delete to authenticated using (user_id = (select auth.uid()));

-- Trigger to keep resources.likes_count always accurate
create or replace function private.sync_resource_likes_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (tg_op = 'INSERT') then
    update public.resources
    set likes_count = likes_count + 1
    where id = new.resource_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update public.resources
    set likes_count = greatest(0, likes_count - 1)
    where id = old.resource_id;
    return old;
  end if;
  return null;
end;
$$;

revoke all on function private.sync_resource_likes_count() from public, anon, authenticated;

drop trigger if exists on_resource_like_changed on public.resource_likes;
create trigger on_resource_like_changed
after insert or delete on public.resource_likes
for each row execute procedure private.sync_resource_likes_count();

-- 3. Personal Bookmarks ("Mes favoris" in Mon espace)
create table if not exists public.resource_bookmarks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  resource_id uuid not null references public.resources (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, resource_id)
);

create index if not exists resource_bookmarks_resource_idx on public.resource_bookmarks (resource_id);

alter table public.resource_bookmarks enable row level security;

grant select, insert, delete on public.resource_bookmarks to authenticated;

drop policy if exists "Users read own bookmarks" on public.resource_bookmarks;
drop policy if exists "Users insert own bookmarks" on public.resource_bookmarks;
drop policy if exists "Users delete own bookmarks" on public.resource_bookmarks;

create policy "Users read own bookmarks" on public.resource_bookmarks
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users insert own bookmarks" on public.resource_bookmarks
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users delete own bookmarks" on public.resource_bookmarks
  for delete to authenticated using (user_id = (select auth.uid()));

-- 4. Lightweight public RPC to increment view count on approved resources only
create or replace function public.increment_resource_views(target_resource_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.resources
  set views_count = views_count + 1
  where id = target_resource_id
    and status = 'approved';
$$;

revoke all on function public.increment_resource_views(uuid) from public;
grant execute on function public.increment_resource_views(uuid) to anon, authenticated;
