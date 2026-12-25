-- v1.9.0 Migration: Global Deduplication (file_hash + external_url) & Shared Tronc-Commun Subjects

-- 1. Global deduplication on public.resources
alter table public.resources
  add column if not exists file_hash text;

create unique index if not exists resources_unique_file_hash_idx
  on public.resources (file_hash)
  where file_hash is not null and status <> 'rejected';

create unique index if not exists resources_unique_external_url_idx
  on public.resources (external_url)
  where external_url is not null and status <> 'rejected';

-- 2. Privacy-safe RPC to check duplicates (including pending rows hidden by RLS) before uploading to Storage
create or replace function public.check_duplicate_resource(
  p_file_hash text default null,
  p_external_url text default null
)
returns table (
  match_type text,
  status text,
  title text,
  specialization_id text,
  semester_id text,
  subject_id text
)
language sql
security definer
stable
set search_path = ''
as $$
  select
    case
      when p_file_hash is not null and p_file_hash <> '' and r.file_hash = p_file_hash then 'file_hash'
      else 'external_url'
    end as match_type,
    r.status,
    r.title,
    r.specialization_id,
    r.semester_id,
    r.subject_id
  from public.resources r
  where r.status <> 'rejected'
    and (
      (p_file_hash is not null and p_file_hash <> '' and r.file_hash = p_file_hash)
      or (p_external_url is not null and p_external_url <> '' and r.external_url = p_external_url)
    )
  limit 1;
$$;

revoke all on function public.check_duplicate_resource(text, text) from public, anon;
grant execute on function public.check_duplicate_resource(text, text) to authenticated;

-- 3. Shared Tronc-Commun subject groups on public.subjects
alter table public.subjects
  add column if not exists shared_group text;

create index if not exists subjects_shared_group_idx
  on public.subjects (shared_group)
  where shared_group is not null;

-- Pre-link known FST DEUST Tronc-Commun modules across MIP, MIPC, and GE-GM
update public.subjects
set shared_group = 'deust-algebre-1'
where cycle_id = 'deust'
  and shared_group is null
  and (specialization_id, semester_id, id) in (
    ('mip', 'S1', 'algebre-1'),
    ('mipc', 'S1', 'algebre-1')
  );

update public.subjects
set shared_group = 'deust-analyse-1'
where cycle_id = 'deust'
  and shared_group is null
  and (specialization_id, semester_id, id) in (
    ('mip', 'S1', 'analyse-1'),
    ('mipc', 'S1', 'analyse-1'),
    ('ge-gm', 'S1', 'analyse-math')
  );

update public.subjects
set shared_group = 'deust-analyse-2'
where cycle_id = 'deust'
  and shared_group is null
  and (specialization_id, semester_id, id) in (
    ('mip', 'S2', 'analyse-2'),
    ('mipc', 'S2', 'analyse-2')
  );

update public.subjects
set shared_group = 'deust-atomistique'
where cycle_id = 'deust'
  and shared_group is null
  and (specialization_id, semester_id, id) in (
    ('mip', 'S1', 'atomistique'),
    ('mipc', 'S1', 'atomistique')
  );

update public.subjects
set shared_group = 'deust-electrostatique'
where cycle_id = 'deust'
  and shared_group is null
  and (specialization_id, semester_id, id) in (
    ('mip', 'S2', 'electrostatique'),
    ('mipc', 'S2', 'electrostatique')
  );

update public.subjects
set shared_group = 'deust-mecanique-point'
where cycle_id = 'deust'
  and shared_group is null
  and (specialization_id, semester_id, id) in (
    ('mip', 'S1', 'mecanique-point'),
    ('mipc', 'S1', 'mecanique-point')
  );

update public.subjects
set shared_group = 'deust-optique'
where cycle_id = 'deust'
  and shared_group is null
  and (specialization_id, semester_id, id) in (
    ('mip', 'S2', 'optique'),
    ('mipc', 'S2', 'optique')
  );
