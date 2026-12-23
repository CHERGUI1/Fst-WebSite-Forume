-- Comprehensive idempotent migration (2026-12-23):
-- 1. Move is_admin() to non-exposed `private` schema & lock down trigger function permissions
-- 2. Make signup profile trigger conflict-safe on duplicate usernames
-- 3. Fix all multiple_permissive_policies warnings across profiles, resources, comments, filieres
-- 4. Create shared `public.subjects` table with RLS and default FST curriculum seed
-- 5. Scope `public.comments` by specialization_id & semester_id + add missing FK indexes
-- 6. Allow authenticated users to clean up unlinked Storage uploads on DB insert failure

-- 1. Private helper schema (keeps SECURITY DEFINER helper off PostgREST /rpc)
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to anon, authenticated;

-- 2. Conflict-safe profile creation trigger & locked-down EXECUTE privileges
create or replace function public.create_profile_for_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  base_username text;
  final_username text;
begin
  base_username := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    split_part(new.email, '@', 1)
  );
  final_username := base_username;

  if exists (
    select 1
    from public.profiles
    where lower(username) = lower(final_username)
  ) then
    final_username := base_username || '_' || substr(replace(new.id::text, '-', ''), 1, 4);
  end if;

  insert into public.profiles (id, username, specialization, level)
  values (
    new.id,
    final_username,
    coalesce(nullif(new.raw_user_meta_data ->> 'specialization', ''), 'mip'),
    coalesce(nullif(new.raw_user_meta_data ->> 'level', ''), 'S1')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.create_profile_for_user() from public, anon, authenticated;

-- 3. Profiles RLS (eliminate recursive self-update & duplicate permissive SELECT policies)
drop policy if exists "Users update own basic profile" on public.profiles;
drop policy if exists "Admins manage profiles" on public.profiles;
drop policy if exists "Profiles visible to self or admins" on public.profiles;
drop policy if exists "Admins insert profiles" on public.profiles;
drop policy if exists "Admins update profiles" on public.profiles;
drop policy if exists "Admins delete profiles" on public.profiles;

create policy "Profiles visible to self or admins" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or (select private.is_admin()));
create policy "Admins insert profiles" on public.profiles
  for insert to authenticated with check ((select private.is_admin()));
create policy "Admins update profiles" on public.profiles
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins delete profiles" on public.profiles
  for delete to authenticated using ((select private.is_admin()));

-- 4. Resources RLS (single permissive policy per action) & missing FK index
drop policy if exists "Anyone can read approved resources" on public.resources;
drop policy if exists "Signed in users submit pending resources" on public.resources;
drop policy if exists "Admins manage resources" on public.resources;
drop policy if exists "Signed in users or admins insert resources" on public.resources;
drop policy if exists "Admins update resources" on public.resources;
drop policy if exists "Admins delete resources" on public.resources;

create policy "Anyone can read approved resources" on public.resources
  for select to anon, authenticated using (
    status = 'approved'
    or uploader_id = (select auth.uid())
    or (select private.is_admin())
  );
create policy "Signed in users or admins insert resources" on public.resources
  for insert to authenticated with check (
    (uploader_id = (select auth.uid()) and status = 'pending' and reviewed_by is null and reviewed_at is null)
    or (select private.is_admin())
  );
create policy "Admins update resources" on public.resources
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins delete resources" on public.resources
  for delete to authenticated using ((select private.is_admin()));

create index if not exists resources_reviewed_by_idx on public.resources (reviewed_by);

-- 5. Comments scoping columns, RLS cleanup, & missing FK index
alter table public.comments add column if not exists specialization_id text;
alter table public.comments add column if not exists semester_id text;

create index if not exists comments_spec_sem_sub_created_idx
  on public.comments (specialization_id, semester_id, subject_id, created_at);
create index if not exists comments_user_id_idx on public.comments (user_id);

drop policy if exists "Anyone can read comments" on public.comments;
drop policy if exists "Signed in users add comments as themselves" on public.comments;
drop policy if exists "Admins manage comments" on public.comments;
drop policy if exists "Admins update comments" on public.comments;
drop policy if exists "Admins delete comments" on public.comments;

create policy "Anyone can read comments" on public.comments
  for select to anon, authenticated using (true);
create policy "Signed in users add comments as themselves" on public.comments
  for insert to authenticated with check (
    user_id = (select auth.uid()) or (select private.is_admin())
  );
create policy "Admins update comments" on public.comments
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins delete comments" on public.comments
  for delete to authenticated using ((select private.is_admin()));

-- 6. Filières table & clean per-action RLS policies
create table if not exists public.filieres (
  cycle_id text not null check (cycle_id in ('deust', 'licence', 'master')),
  id text not null,
  name text not null,
  description text not null default '',
  modules_count integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (cycle_id, id)
);

alter table public.filieres enable row level security;

grant select on public.filieres to anon, authenticated;
grant insert, update, delete on public.filieres to authenticated;

drop policy if exists "Anyone can read filieres" on public.filieres;
drop policy if exists "Admins manage filieres" on public.filieres;
drop policy if exists "Admins insert filieres" on public.filieres;
drop policy if exists "Admins update filieres" on public.filieres;
drop policy if exists "Admins delete filieres" on public.filieres;

create policy "Anyone can read filieres" on public.filieres
  for select to anon, authenticated using (true);
create policy "Admins insert filieres" on public.filieres
  for insert to authenticated with check ((select private.is_admin()));
create policy "Admins update filieres" on public.filieres
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins delete filieres" on public.filieres
  for delete to authenticated using ((select private.is_admin()));

delete from public.filieres
where cycle_id = 'deust'
  and id in ('genie-informatique', 'genie-mecanique', 'genie-electrique', 'genie-industriel');

insert into public.filieres (cycle_id, id, name, description, modules_count) values
  ('deust', 'mip', 'MIP (Maths, Info, Physique)', 'Tronc commun d’accès aux filières d’informatique et d’ingénierie.', 24),
  ('deust', 'mipc', 'MIPC (Maths, Info, Physique, Chimie)', 'Tronc commun axé sur les sciences physiques et chimiques appliquées.', 24),
  ('deust', 'bcg', 'BCG (Biologie, Chimie, Géologie)', 'Sciences de la vie, de la matière et de l’environnement.', 24),
  ('deust', 'ge-gm', 'GE-GM (Génie Électrique & Mécanique)', 'Sciences fondamentales et technologies de l’ingénieur.', 24),
  ('licence', 'genie-informatique', 'LST Génie Informatique', 'Génie logiciel, architectures web, bases de données et réseaux.', 12),
  ('licence', 'genie-mecanique', 'LST Génie Mécanique', 'Conception mécanique, modélisation et productique industrielle.', 12),
  ('licence', 'genie-electrique', 'LST Génie Électrique', 'Électronique avancée, automatique et systèmes communicants.', 12),
  ('licence', 'genie-industriel', 'LST Génie Industriel', 'Supply chain, gestion de la qualité et optimisation de production.', 12),
  ('master', 'mst-ia', 'MST Intelligence Artificielle & Data', 'Apprentissage profond, big data analytics et vision artificielle.', 16),
  ('master', 'mst-iot', 'MST Systèmes Embarqués & IoT', 'Conception de cartes intelligentes, protocoles temps réel et IoT.', 16)
on conflict (cycle_id, id) do update set
  name = excluded.name,
  description = excluded.description,
  modules_count = excluded.modules_count;

-- 7. Shared Subjects (Modules) table
create table if not exists public.subjects (
  cycle_id text not null check (cycle_id in ('deust', 'licence', 'master')),
  specialization_id text not null,
  semester_id text not null check (semester_id in ('S1', 'S2', 'S3', 'S4', 'S5', 'S6')),
  id text not null,
  name text not null,
  created_at timestamptz not null default now(),
  primary key (cycle_id, specialization_id, semester_id, id),
  foreign key (cycle_id, specialization_id) references public.filieres (cycle_id, id) on delete cascade
);

create index if not exists subjects_lookup_idx
  on public.subjects (cycle_id, specialization_id, semester_id, name);

alter table public.subjects enable row level security;

grant select on public.subjects to anon, authenticated;
grant insert, update, delete on public.subjects to authenticated;

drop policy if exists "Anyone can read subjects" on public.subjects;
drop policy if exists "Admins insert subjects" on public.subjects;
drop policy if exists "Admins update subjects" on public.subjects;
drop policy if exists "Admins delete subjects" on public.subjects;

create policy "Anyone can read subjects" on public.subjects
  for select to anon, authenticated using (true);
create policy "Admins insert subjects" on public.subjects
  for insert to authenticated with check ((select private.is_admin()));
create policy "Admins update subjects" on public.subjects
  for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins delete subjects" on public.subjects
  for delete to authenticated using ((select private.is_admin()));

insert into public.subjects (cycle_id, specialization_id, semester_id, id, name) values
  -- DEUST : MIP
  ('deust', 'mip', 'S1', 'analyse-1', 'Analyse 1 : Suites et Fonctions'),
  ('deust', 'mip', 'S1', 'algebre-1', 'Algèbre 1 : Polynômes et Espaces Vectoriels'),
  ('deust', 'mip', 'S1', 'mecanique-point', 'Mécanique du Point Matériel'),
  ('deust', 'mip', 'S1', 'thermodynamique', 'Thermodynamique Physique'),
  ('deust', 'mip', 'S1', 'atomistique', 'Atomistique et Liaisons Chimiques'),
  ('deust', 'mip', 'S1', 'informatique-1', 'Algorithmique & Programmation C'),
  ('deust', 'mip', 'S2', 'analyse-2', 'Analyse 2 : Intégrales et Équations Diff.'),
  ('deust', 'mip', 'S2', 'algebre-2', 'Algèbre 2 : Applications Linéaires et Matrices'),
  ('deust', 'mip', 'S2', 'electrostatique', 'Électrostatique et Électrocinétique'),
  ('deust', 'mip', 'S2', 'optique', 'Optique Géométrique et Ondulatoire'),
  ('deust', 'mip', 'S2', 'chimie-solutions', 'Chimie en Solution'),
  ('deust', 'mip', 'S2', 'structures-donnees', 'Structures de Données'),
  ('deust', 'mip', 'S3', 'analyse-3', 'Analyse 3 : Séries et Fonctions à Plusieurs Var.'),
  ('deust', 'mip', 'S3', 'electromagnetisme', 'Électromagnétisme'),
  ('deust', 'mip', 'S3', 'systemes-exploitation', 'Systèmes d’Exploitation (Linux)'),
  ('deust', 'mip', 'S3', 'probabilites', 'Probabilités et Statistiques'),
  ('deust', 'mip', 'S4', 'analyse-numerique', 'Analyse Numérique'),
  ('deust', 'mip', 'S4', 'bases-donnees', 'Bases de Données Relationnelles'),
  ('deust', 'mip', 'S4', 'poo-java', 'Programmation Orientée Objet (Java)'),
  ('deust', 'mip', 'S4', 'electronique-analogique', 'Électronique Analogique'),
  -- DEUST : MIPC
  ('deust', 'mipc', 'S1', 'analyse-1', 'Analyse 1'),
  ('deust', 'mipc', 'S1', 'algebre-1', 'Algèbre 1'),
  ('deust', 'mipc', 'S1', 'thermo-chimique', 'Thermodynamique Chimique'),
  ('deust', 'mipc', 'S1', 'atomistique', 'Atomistique'),
  ('deust', 'mipc', 'S1', 'mecanique-point', 'Mécanique du Point'),
  ('deust', 'mipc', 'S2', 'analyse-2', 'Analyse 2'),
  ('deust', 'mipc', 'S2', 'electrostatique', 'Électrostatique'),
  ('deust', 'mipc', 'S2', 'chimie-organique', 'Chimie Organique 1'),
  ('deust', 'mipc', 'S2', 'optique', 'Optique Géométrique'),
  -- DEUST : BCG
  ('deust', 'bcg', 'S1', 'biologie-cellulaire', 'Biologie Cellulaire'),
  ('deust', 'bcg', 'S1', 'geologie-generale', 'Géologie Générale'),
  ('deust', 'bcg', 'S1', 'chimie-generale', 'Chimie Générale'),
  ('deust', 'bcg', 'S1', 'physique-biologie', 'Physique pour les Sciences de la Vie'),
  ('deust', 'bcg', 'S2', 'biologie-animale', 'Biologie Animale'),
  ('deust', 'bcg', 'S2', 'biologie-vegetale', 'Biologie Végétale'),
  ('deust', 'bcg', 'S2', 'chimie-organique-bio', 'Chimie Organique & Biochimie'),
  -- DEUST : GE-GM
  ('deust', 'ge-gm', 'S1', 'analyse-math', 'Analyse Mathématique'),
  ('deust', 'ge-gm', 'S1', 'dessin-technique', 'Dessin Technique & CAO'),
  ('deust', 'ge-gm', 'S1', 'circuits-electriques', 'Circuits Électriques'),
  ('deust', 'ge-gm', 'S1', 'physique-mecanique', 'Physique Mécanique'),
  ('deust', 'ge-gm', 'S2', 'electronique-base', 'Électronique Fondamentale'),
  ('deust', 'ge-gm', 'S2', 'science-materiaux', 'Science des Matériaux'),
  ('deust', 'ge-gm', 'S2', 'automatisme', 'Automatique Linéaire'),
  -- LICENCE : LST Génie Informatique (S5 & S6)
  ('licence', 'genie-informatique', 'S5', 'genie-logiciel', 'Génie Logiciel & UML'),
  ('licence', 'genie-informatique', 'S5', 'reseaux-tcp-ip', 'Réseaux Informatiques & TCP/IP'),
  ('licence', 'genie-informatique', 'S5', 'dev-web-fullstack', 'Développement Web Fullstack'),
  ('licence', 'genie-informatique', 'S5', 'conception-sgbd', 'Administration & Conception SGBD'),
  ('licence', 'genie-informatique', 'S5', 'recherche-operationnelle', 'Recherche Opérationnelle'),
  ('licence', 'genie-informatique', 'S6', 'cloud-devops', 'Cloud Computing & DevOps'),
  ('licence', 'genie-informatique', 'S6', 'securite-informatique', 'Sécurité Informatique & Cryptographie'),
  ('licence', 'genie-informatique', 'S6', 'frameworks-mobiles', 'Développement Mobile (React Native / Flutter)'),
  ('licence', 'genie-informatique', 'S6', 'pfe-licence', 'Projet de Fin d’Études (PFE)'),
  -- LICENCE : LST Génie Mécanique (S5 & S6)
  ('licence', 'genie-mecanique', 'S5', 'mecanique-fluides', 'Mécanique des Fluides'),
  ('licence', 'genie-mecanique', 'S5', 'thermodynamique-appliquee', 'Thermodynamique Appliquée'),
  ('licence', 'genie-mecanique', 'S5', 'rdm-avancee', 'Résistance des Matériaux Avancée'),
  ('licence', 'genie-mecanique', 'S5', 'fabrication-mecanique', 'Procédés de Fabrication Mécanique'),
  ('licence', 'genie-mecanique', 'S6', 'elements-machines', 'Conception des Éléments de Machines'),
  ('licence', 'genie-mecanique', 'S6', 'maintenance-industrielle', 'Maintenance & Fiabilité Industrielle'),
  ('licence', 'genie-mecanique', 'S6', 'pfe-mecanique', 'Projet de Fin d’Études (PFE)'),
  -- LICENCE : LST Génie Électrique (S5 & S6)
  ('licence', 'genie-electrique', 'S5', 'electronique-puissance', 'Électronique de Puissance'),
  ('licence', 'genie-electrique', 'S5', 'traitement-signal', 'Traitement du Signal'),
  ('licence', 'genie-electrique', 'S5', 'machines-electriques', 'Machines Électriques & Entraînements'),
  ('licence', 'genie-electrique', 'S5', 'microcontroleurs', 'Microcontrôleurs et Microprocesseurs'),
  ('licence', 'genie-electrique', 'S6', 'reseaux-electriques', 'Réseaux Électriques & Énergies Renouvelables'),
  ('licence', 'genie-electrique', 'S6', 'telecoms', 'Systèmes de Télécommunications'),
  ('licence', 'genie-electrique', 'S6', 'pfe-electrique', 'Projet de Fin d’Études (PFE)'),
  -- LICENCE : LST Génie Industriel (S5 & S6)
  ('licence', 'genie-industriel', 'S5', 'gestion-production', 'Gestion de Production & GPAO'),
  ('licence', 'genie-industriel', 'S5', 'supply-chain', 'Logistique & Supply Chain Management'),
  ('licence', 'genie-industriel', 'S5', 'qualite-securite', 'Management de la Qualité (ISO / Lean)'),
  ('licence', 'genie-industriel', 'S5', 'analyse-financiere', 'Comptabilité et Gestion Financière'),
  ('licence', 'genie-industriel', 'S6', 'lean-manufacturing', 'Lean Manufacturing & Six Sigma'),
  ('licence', 'genie-industriel', 'S6', 'gestion-projets', 'Gestion de Projets Industriels'),
  ('licence', 'genie-industriel', 'S6', 'pfe-industriel', 'Projet de Fin d’Études (PFE)'),
  -- MASTER : MST IA & Data
  ('master', 'mst-ia', 'S1', 'machine-learning', 'Machine Learning Avancé'),
  ('master', 'mst-ia', 'S1', 'big-data-tech', 'Architectures Big Data (Hadoop / Spark)'),
  ('master', 'mst-ia', 'S1', 'optimisation-convexe', 'Optimisation pour Data Science'),
  ('master', 'mst-ia', 'S1', 'python-data', 'Programmation Avancée Python'),
  ('master', 'mst-ia', 'S2', 'deep-learning', 'Deep Learning & Réseaux de Neurones'),
  ('master', 'mst-ia', 'S2', 'nlp', 'Traitement du Langage Naturel (NLP)'),
  ('master', 'mst-ia', 'S2', 'computer-vision', 'Vision par Ordinateur'),
  ('master', 'mst-ia', 'S3', 'reinforcement-learning', 'Apprentissage par Renforcement'),
  ('master', 'mst-ia', 'S3', 'mlops', 'MLOps & Déploiement de Modèles IA'),
  ('master', 'mst-ia', 'S4', 'pfe-master', 'Stage de Fin d’Études / PFE')
on conflict (cycle_id, specialization_id, semester_id, id) do nothing;

-- 8. Update storage policies to use private.is_admin() & allow orphaned upload cleanup
drop policy if exists "Users read approved resource files and admins read all" on storage.objects;
drop policy if exists "Admins delete resource files" on storage.objects;
drop policy if exists "Users delete own unlinked files" on storage.objects;

create policy "Users read approved resource files and admins read all" on storage.objects
  for select to anon, authenticated using (
    bucket_id = 'unishare-resources' and (
      exists (select 1 from public.resources r where r.file_path = name and r.status = 'approved')
      or exists (select 1 from public.resources r where r.file_path = name and r.uploader_id = (select auth.uid()))
      or (select private.is_admin())
    )
  );

create policy "Admins or uploaders delete unlinked resource files" on storage.objects
  for delete to authenticated using (
    bucket_id = 'unishare-resources' and (
      (select private.is_admin())
      or (
        (storage.foldername(name))[1] = (select auth.uid())::text
        and not exists (select 1 from public.resources r where r.file_path = name)
      )
    )
  );

-- 9. Drop old public.is_admin() now that all policies reference private.is_admin()
drop function if exists public.is_admin();
