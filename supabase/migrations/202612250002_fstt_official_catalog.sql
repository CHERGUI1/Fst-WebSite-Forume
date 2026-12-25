-- v1.9.1 Migration: Official FST Tanger (FSTT) 2026-2027 Catalog
-- 8 DEUST filières (S1 & S3 official modules + shared_group), 15 LST filières (S5 official modules + S6 PFE + shared_group), 8 MST filières.
-- Cleans old placeholder test resources and remaps existing profiles cleanly.

-- 1. Clean old placeholder test resources & comments (approved by owner before public launch)
delete from public.comments;
delete from public.resources;

-- 2. Update default specialization on public.profiles & safely remap existing profiles to new FSTT IDs
alter table public.profiles
  alter column specialization set default 'ginfo';

update public.profiles
set specialization = case specialization
  when 'mip' then 'ginfo'
  when 'mipc' then 'gphys'
  when 'bcg' then 'gbio'
  when 'ge-gm' then 'gmsi'
  when 'genie-informatique' then 'lst-idai'
  when 'genie-mecanique' then 'lst-dip'
  when 'genie-electrique' then 'lst-gel'
  when 'genie-industriel' then 'lst-gd'
  when 'mst-ia' then 'mst-idia'
  when 'mst-iot' then 'mst-sic'
  else specialization
end;

-- 3. Replace filières (cascades old placeholder subjects)
delete from public.filieres;

insert into public.filieres (cycle_id, id, name, description, modules_count) values
  -- DEUST (8 filières officielles FSTT - Nouveau Système)
  ('deust', 'ginfo', 'GINFO / GI — Génie Informatique', 'Algorithmique, programmation, architecture des ordinateurs, microcontrôleurs et mathématiques.', 28),
  ('deust', 'msd', 'MSD — Mathématiques & Sciences des Données', 'Analyse, algèbre avancée, statistiques, probabilités et data processing.', 28),
  ('deust', 'gphys', 'GPHYS / GP — Génie Physique', 'Physique fondamentale, mécanique des solides, électromagnétisme et circuits.', 28),
  ('deust', 'gchim', 'GCHIM / GC — Génie Chimique', 'Chimie minérale, chimie organique, réactivité chimique et biochimie.', 28),
  ('deust', 'gbio', 'GBIO / GB — Génie Biologique', 'Biologie cellulaire, microbiologie, histologie, embryologie et biochimie structurale.', 28),
  ('deust', 'gegeo', 'GEGEO / GEG — Environnement & Géosciences', 'Géodynamique, géomatique, stratigraphie, pétrographie et sciences de la Terre.', 28),
  ('deust', 'gese', 'GESE — Génie Électrique & Systèmes Embarqués', 'Circuits électriques, électronique analogique, capteurs et instrumentation.', 28),
  ('deust', 'gmsi', 'GMSI — Génie Mécanique & Systèmes Industriels', 'Mécanique des solides, électromagnétisme, circuits et sciences de l’ingénieur.', 28),

  -- Licence Sciences et Techniques — LST (15 filières officielles FSTT - S5 & S6)
  ('licence', 'lst-idai', 'LST IDAI — Développement d’Applications Informatiques', 'Développement web, bases de données avancées, POO, ERP, IoT et réseaux.', 14),
  ('licence', 'lst-id', 'LST ID — Ingénierie des Données', 'Intelligence artificielle, Python data science, UML, sécurité web et graphes.', 14),
  ('licence', 'lst-gm', 'LST GM — Génie Mathématique', 'Optimisation, intégration, inférence statistique, analyse sous R, IA et topologie.', 14),
  ('licence', 'lst-ssd', 'LST SSD — Statistique et Science des Données', 'Inférence statistique avancée, analyse de données sous R, IA et optimisation.', 14),
  ('licence', 'lst-gel', 'LST GEL — Génie Électrique', 'Électricité industrielle, électronique de puissance, automates et machines électriques.', 14),
  ('licence', 'lst-se', 'LST SE — Systèmes Embarqués', 'Circuits logiques programmables, systèmes embarqués, automates et IoT.', 14),
  ('licence', 'lst-dip', 'LST DIP — Design Industriel et Productique', 'Éléments de machines, CAO, fabrication mécanique, métrologie et maintenance.', 14),
  ('licence', 'lst-gd', 'LST GD — Génie Industriel', 'Gestion de production, qualité, machines hydrauliques et thermiques, maintenance.', 14),
  ('licence', 'lst-gc', 'LST GC — Génie Civil', 'Béton armé, dynamique parasismique, géotechnique, RDM et Revit MEP.', 14),
  ('licence', 'lst-gen', 'LST GEN — Génie Énergétique', 'Énergies renouvelables, transferts thermiques, mécanique des fluides et IA énergétique.', 14),
  ('licence', 'lst-gp', 'LST GP — Génie des Procédés', 'Calcul de réacteurs, traitement des eaux, régulation et opérations unitaires.', 14),
  ('licence', 'lst-tac', 'LST TAC — Techniques d’Analyses Chimiques', 'Cristallochimie, spectroscopie, électrochimie, chimie organique et chémoinformatique.', 14),
  ('licence', 'lst-bs', 'LST BS — Biotechnologie et Santé', 'Biologie moléculaire, génétique, enzymologie, bioinformatique et génie microbiologique.', 14),
  ('licence', 'lst-bv', 'LST BV — Biotechnologie Végétale', 'Biologie moléculaire, génétique, enzymologie, bioinformatique et biotechnologies végétales.', 14),
  ('licence', 'lst-rrn', 'LST RRN — Risques et Ressources Naturels', 'Géophysique, géotechnique, SIG, télédétection, analyse de données et risques.', 14),

  -- Master Sciences et Techniques — MST (8 filières officielles FSTT)
  ('master', 'mst-idia', 'MST IDIA — Ingénierie des Données & Intelligence Artificielle', 'Machine learning, deep learning, big data et systèmes intelligents.', 16),
  ('master', 'mst-sic', 'MST SIC — Systèmes Intelligents et Cybersécurité', 'Sécurité des systèmes d’information, réseaux avancés et architectures intelligentes.', 16),
  ('master', 'mst-masa', 'MST MASA — Mathématiques Appliquées & Statistique Avancée', 'Modélisation mathématique, calcul scientifique et statistique approfondie.', 16),
  ('master', 'mst-gc', 'MST GC — Génie Civil', 'Structures avancées, géotechnique, ouvrages d’art et management de projets BTP.', 16),
  ('master', 'mst-genrg', 'MST G.ENRG — Génie Énergétique', 'Efficacité énergétique, énergies renouvelables et systèmes thermiques avancés.', 16),
  ('master', 'mst-sgma', 'MST SGMA — Sciences & Génie des Matériaux Avancés', 'Physico-chimie des matériaux, caractérisation et ingénierie industrielle.', 16),
  ('master', 'mst-biotech', 'MST BIOTECH — Biotechnologies Avancées', 'Options Biotechnologie Végétale et Biotechnologie & Santé.', 16),
  ('master', 'mst-iuti', 'MST IUTI — Ingénierie de l’Urbanisme & Territoires Intelligents', 'Aménagement durable, SIG avancé, géomatique et territoires intelligents.', 16);

-- 4. Seed ALL official DEUST S1 & S3 modules (112 modules) with exact shared_group links
insert into public.subjects (cycle_id, specialization_id, semester_id, id, name, shared_group) values
  -- ===== DEUST S1 : GINFO =====
  ('deust', 'ginfo', 'S1', 'analyse-1', 'Analyse 1', 's1-analyse-1'),
  ('deust', 'ginfo', 'S1', 'algebre-1', 'Algèbre 1', 's1-algebre-1'),
  ('deust', 'ginfo', 'S1', 'algo-prog-1', 'Algorithmique et Programmation 1', 's1-algo-prog-1'),
  ('deust', 'ginfo', 'S1', 'electricite', 'Électricité', 's1-electricite'),
  ('deust', 'ginfo', 'S1', 'thermodynamique', 'Thermodynamique', 's1-thermodynamique'),
  ('deust', 'ginfo', 'S1', 'power-skills', 'Power Skills', 's1-power-skills'),
  ('deust', 'ginfo', 'S1', 'langues-etrangeres', 'Langues Étrangères', 's1-langues-etrangeres'),

  -- ===== DEUST S1 : MSD =====
  ('deust', 'msd', 'S1', 'analyse-1', 'Analyse 1', 's1-analyse-1'),
  ('deust', 'msd', 'S1', 'algebre-1', 'Algèbre 1', 's1-algebre-1'),
  ('deust', 'msd', 'S1', 'algo-prog-1', 'Algorithmique et Programmation 1', 's1-algo-prog-1'),
  ('deust', 'msd', 'S1', 'electricite', 'Électricité', 's1-electricite'),
  ('deust', 'msd', 'S1', 'thermodynamique', 'Thermodynamique', 's1-thermodynamique'),
  ('deust', 'msd', 'S1', 'power-skills', 'Power Skills', 's1-power-skills'),
  ('deust', 'msd', 'S1', 'langues-etrangeres', 'Langues Étrangères', 's1-langues-etrangeres'),

  -- ===== DEUST S1 : GPHYS =====
  ('deust', 'gphys', 'S1', 'analyse-1', 'Analyse 1', 's1-analyse-1'),
  ('deust', 'gphys', 'S1', 'algebre-1', 'Algèbre 1', 's1-algebre-1'),
  ('deust', 'gphys', 'S1', 'algo-prog-1', 'Algorithmique et Programmation 1', 's1-algo-prog-1'),
  ('deust', 'gphys', 'S1', 'electricite', 'Électricité', 's1-electricite'),
  ('deust', 'gphys', 'S1', 'circuits-electronique', 'Circuits Électriques et Électronique', 's1-circuits-electronique'),
  ('deust', 'gphys', 'S1', 'power-skills', 'Power Skills', 's1-power-skills'),
  ('deust', 'gphys', 'S1', 'langues-etrangeres', 'Langues Étrangères', 's1-langues-etrangeres'),

  -- ===== DEUST S1 : GCHIM =====
  ('deust', 'gchim', 'S1', 'analyse-1', 'Analyse 1', 's1-analyse-1'),
  ('deust', 'gchim', 'S1', 'algebre-1', 'Algèbre 1', 's1-algebre-1'),
  ('deust', 'gchim', 'S1', 'algo-prog-1', 'Algorithmique et Programmation 1', 's1-algo-prog-1'),
  ('deust', 'gchim', 'S1', 'electricite', 'Électricité', 's1-electricite'),
  ('deust', 'gchim', 'S1', 'circuits-electronique', 'Circuits Électriques et Électronique', 's1-circuits-electronique'),
  ('deust', 'gchim', 'S1', 'power-skills', 'Power Skills', 's1-power-skills'),
  ('deust', 'gchim', 'S1', 'langues-etrangeres', 'Langues Étrangères', 's1-langues-etrangeres'),

  -- ===== DEUST S1 : GBIO =====
  ('deust', 'gbio', 'S1', 'cosmologie-geodynamique', 'Cosmologie & Géodynamique Interne', 's1-cosmologie-geodynamique'),
  ('deust', 'gbio', 'S1', 'analyse-algebre-1', 'Analyse 1 / Algèbre 1', 's1-analyse-algebre-1'),
  ('deust', 'gbio', 'S1', 'biologie-cellulaire', 'Biologie Cellulaire', 's1-biologie-cellulaire'),
  ('deust', 'gbio', 'S1', 'structure-matiere', 'Structure de la Matière', 's1-structure-matiere'),
  ('deust', 'gbio', 'S1', 'optique-radioactivite', 'Optique et Radioactivité', 's1-optique-radioactivite'),
  ('deust', 'gbio', 'S1', 'power-skills', 'Power Skills', 's1-power-skills'),
  ('deust', 'gbio', 'S1', 'langues-etrangeres', 'Langues Étrangères', 's1-langues-etrangeres'),

  -- ===== DEUST S1 : GEGEO =====
  ('deust', 'gegeo', 'S1', 'cosmologie-geodynamique', 'Cosmologie & Géodynamique Interne', 's1-cosmologie-geodynamique'),
  ('deust', 'gegeo', 'S1', 'analyse-algebre-1', 'Analyse 1 / Algèbre 1', 's1-analyse-algebre-1'),
  ('deust', 'gegeo', 'S1', 'biologie-cellulaire', 'Biologie Cellulaire', 's1-biologie-cellulaire'),
  ('deust', 'gegeo', 'S1', 'structure-matiere', 'Structure de la Matière', 's1-structure-matiere'),
  ('deust', 'gegeo', 'S1', 'optique-radioactivite', 'Optique et Radioactivité', 's1-optique-radioactivite'),
  ('deust', 'gegeo', 'S1', 'power-skills', 'Power Skills', 's1-power-skills'),
  ('deust', 'gegeo', 'S1', 'langues-etrangeres', 'Langues Étrangères', 's1-langues-etrangeres'),

  -- ===== DEUST S1 : GESE =====
  ('deust', 'gese', 'S1', 'analyse-1', 'Analyse 1', 's1-analyse-1'),
  ('deust', 'gese', 'S1', 'algebre-1', 'Algèbre 1', 's1-algebre-1'),
  ('deust', 'gese', 'S1', 'algo-prog-1', 'Algorithmique et Programmation 1', 's1-algo-prog-1'),
  ('deust', 'gese', 'S1', 'electricite', 'Électricité', 's1-electricite'),
  ('deust', 'gese', 'S1', 'circuits-electronique', 'Circuits Électriques et Électronique', 's1-circuits-electronique'),
  ('deust', 'gese', 'S1', 'power-skills', 'Power Skills', 's1-power-skills'),
  ('deust', 'gese', 'S1', 'langues-etrangeres', 'Langues Étrangères', 's1-langues-etrangeres'),

  -- ===== DEUST S1 : GMSI =====
  ('deust', 'gmsi', 'S1', 'analyse-1', 'Analyse 1', 's1-analyse-1'),
  ('deust', 'gmsi', 'S1', 'algebre-1', 'Algèbre 1', 's1-algebre-1'),
  ('deust', 'gmsi', 'S1', 'algo-prog-1', 'Algorithmique et Programmation 1', 's1-algo-prog-1'),
  ('deust', 'gmsi', 'S1', 'electricite', 'Électricité', 's1-electricite'),
  ('deust', 'gmsi', 'S1', 'circuits-electronique', 'Circuits Électriques et Électronique', 's1-circuits-electronique'),
  ('deust', 'gmsi', 'S1', 'power-skills', 'Power Skills', 's1-power-skills'),
  ('deust', 'gmsi', 'S1', 'langues-etrangeres', 'Langues Étrangères', 's1-langues-etrangeres'),

  -- ===== DEUST S3 : GINFO (GI) =====
  ('deust', 'ginfo', 'S3', 'statistiques-probabilites', 'Statistiques et Probabilités', 's3-statistiques-probabilites'),
  ('deust', 'ginfo', 'S3', 'algo-prog-2', 'Algorithmique & Programmation 2', 's3-algo-prog-2'),
  ('deust', 'ginfo', 'S3', 'analyse-3', 'Analyse 3', 's3-analyse-3'),
  ('deust', 'ginfo', 'S3', 'microcontroleur-capteurs', 'Microcontrôleur et Capteurs', null),
  ('deust', 'ginfo', 'S3', 'architecture-ordinateurs', 'Architecture des Ordinateurs', null),
  ('deust', 'ginfo', 'S3', 'power-skills', 'Power Skills', 's3-power-skills'),
  ('deust', 'ginfo', 'S3', 'langues-etrangeres', 'Langues Étrangères (Anglais)', 's3-langues-etrangeres'),

  -- ===== DEUST S3 : MSD =====
  ('deust', 'msd', 'S3', 'statistiques-probabilites', 'Statistiques et Probabilités', 's3-statistiques-probabilites'),
  ('deust', 'msd', 'S3', 'algo-prog-2', 'Algorithmique & Programmation 2', 's3-algo-prog-2'),
  ('deust', 'msd', 'S3', 'analyse-3', 'Analyse 3', 's3-analyse-3'),
  ('deust', 'msd', 'S3', 'algebre-3', 'Algèbre 3', null),
  ('deust', 'msd', 'S3', 'enquetes-data-processing', 'Enquêtes et Techniques de Sondage / Data Processing', null),
  ('deust', 'msd', 'S3', 'power-skills', 'Power Skills', 's3-power-skills'),
  ('deust', 'msd', 'S3', 'langues-etrangeres', 'Langues Étrangères (Anglais)', 's3-langues-etrangeres'),

  -- ===== DEUST S3 : GPHYS (GP) =====
  ('deust', 'gphys', 'S3', 'statistiques-probabilites', 'Statistiques et Probabilités', 's3-statistiques-probabilites'),
  ('deust', 'gphys', 'S3', 'algo-prog-2', 'Algorithmique & Programmation 2', 's3-algo-prog-2'),
  ('deust', 'gphys', 'S3', 'analyse-3', 'Analyse 3', 's3-analyse-3'),
  ('deust', 'gphys', 'S3', 'electromagnetisme', 'Électromagnétisme', 's3-electromagnetisme'),
  ('deust', 'gphys', 'S3', 'mecanique-solides', 'Mécanique des Solides', 's3-mecanique-solides'),
  ('deust', 'gphys', 'S3', 'power-skills', 'Power Skills', 's3-power-skills'),
  ('deust', 'gphys', 'S3', 'langues-etrangeres', 'Langues Étrangères (Anglais)', 's3-langues-etrangeres'),

  -- ===== DEUST S3 : GCHIM (GC) =====
  ('deust', 'gchim', 'S3', 'statistiques-probabilites', 'Statistiques et Probabilités', 's3-statistiques-probabilites'),
  ('deust', 'gchim', 'S3', 'chimie-minerale-1', 'Chimie Minérale 1', 's3-chimie-minerale'),
  ('deust', 'gchim', 'S3', 'chimie-organique-1', 'Chimie Organique 1', 's3-chimie-organique'),
  ('deust', 'gchim', 'S3', 'reactivite-chimique', 'Réactivité Chimique', null),
  ('deust', 'gchim', 'S3', 'biochimie-structurale-metabolique', 'Biochimie Structurale et Métabolique', 's3-biochimie-structurale'),
  ('deust', 'gchim', 'S3', 'power-skills', 'Power Skills', 's3-power-skills'),
  ('deust', 'gchim', 'S3', 'langues-etrangeres', 'Langues Étrangères (Anglais)', 's3-langues-etrangeres'),

  -- ===== DEUST S3 : GBIO (GB) =====
  ('deust', 'gbio', 'S3', 'statistiques-probabilites', 'Statistiques et Probabilités', 's3-statistiques-probabilites'),
  ('deust', 'gbio', 'S3', 'microbiologie', 'Microbiologie', null),
  ('deust', 'gbio', 'S3', 'chimie-organique', 'Chimie Organique', 's3-chimie-organique'),
  ('deust', 'gbio', 'S3', 'histologie-embryologie', 'Histologie / Embryologie', null),
  ('deust', 'gbio', 'S3', 'biochimie-structurale', 'Biochimie Structurale', 's3-biochimie-structurale'),
  ('deust', 'gbio', 'S3', 'power-skills', 'Power Skills', 's3-power-skills'),
  ('deust', 'gbio', 'S3', 'langues-etrangeres', 'Langues Étrangères (Anglais)', 's3-langues-etrangeres'),

  -- ===== DEUST S3 : GEGEO (GEG) =====
  ('deust', 'gegeo', 'S3', 'statistiques-analyse-donnees', 'Statistiques et Analyse des Données', 's3-statistiques-probabilites'),
  ('deust', 'gegeo', 'S3', 'chimie-minerale', 'Chimie Minérale', 's3-chimie-minerale'),
  ('deust', 'gegeo', 'S3', 'geomatique', 'Géomatique', null),
  ('deust', 'gegeo', 'S3', 'stratigraphie-paleo', 'Stratigraphie / Paléo-Environnement', null),
  ('deust', 'gegeo', 'S3', 'petrographie-mineralogie', 'Pétrographie / Minéralogie', null),
  ('deust', 'gegeo', 'S3', 'power-skills', 'Power Skills', 's3-power-skills'),
  ('deust', 'gegeo', 'S3', 'langues-etrangeres', 'Langues Étrangères (Anglais)', 's3-langues-etrangeres'),

  -- ===== DEUST S3 : GESE =====
  ('deust', 'gese', 'S3', 'statistiques-probabilites', 'Statistiques et Probabilités', 's3-statistiques-probabilites'),
  ('deust', 'gese', 'S3', 'algo-prog-2', 'Algorithmique & Programmation 2', 's3-algo-prog-2'),
  ('deust', 'gese', 'S3', 'electromagnetisme', 'Électromagnétisme', 's3-electromagnetisme'),
  ('deust', 'gese', 'S3', 'electronique-analogique', 'Électronique Analogique', null),
  ('deust', 'gese', 'S3', 'capteurs-instrumentation', 'Capteurs et Instrumentation', null),
  ('deust', 'gese', 'S3', 'power-skills', 'Power Skills', 's3-power-skills'),
  ('deust', 'gese', 'S3', 'langues-etrangeres', 'Langues Étrangères (Anglais)', 's3-langues-etrangeres'),

  -- ===== DEUST S3 : GMSI =====
  ('deust', 'gmsi', 'S3', 'statistiques-probabilites', 'Statistiques et Probabilités', 's3-statistiques-probabilites'),
  ('deust', 'gmsi', 'S3', 'algo-prog-2', 'Algorithmique & Programmation 2', 's3-algo-prog-2'),
  ('deust', 'gmsi', 'S3', 'analyse-3', 'Analyse 3', 's3-analyse-3'),
  ('deust', 'gmsi', 'S3', 'electromagnetisme', 'Électromagnétisme', 's3-electromagnetisme'),
  ('deust', 'gmsi', 'S3', 'mecanique-solides', 'Mécanique des Solides', 's3-mecanique-solides'),
  ('deust', 'gmsi', 'S3', 'power-skills', 'Power Skills', 's3-power-skills'),
  ('deust', 'gmsi', 'S3', 'langues-etrangeres', 'Langues Étrangères (Anglais)', 's3-langues-etrangeres'),

  -- ===== LICENCE (LST) S5 : BS & BV (7 modules chacun, tous partagés) =====
  ('licence', 'lst-bs', 'S5', 'biologie-moleculaire', 'Biologie Moléculaire', 's5-bio-moleculaire'),
  ('licence', 'lst-bs', 'S5', 'genetique', 'Génétique', 's5-bio-genetique'),
  ('licence', 'lst-bs', 'S5', 'enzymologie', 'Enzymologie', 's5-bio-enzymologie'),
  ('licence', 'lst-bs', 'S5', 'bioinformatique', 'Introduction à la Bioinformatique', 's5-bio-bioinformatique'),
  ('licence', 'lst-bs', 'S5', 'genie-microbiologique', 'Génie Microbiologique', 's5-bio-microbiologique'),
  ('licence', 'lst-bs', 'S5', 'techniques-biologie', 'Techniques Appliquées à la Biologie', 's5-bio-techniques'),
  ('licence', 'lst-bs', 'S5', 'entrepreneuriat', 'Entrepreneuriat', 's5-entrepreneuriat'),
  ('licence', 'lst-bs', 'S6', 'pfe', 'Projet de Fin d’Études (PFE)', null),

  ('licence', 'lst-bv', 'S5', 'biologie-moleculaire', 'Biologie Moléculaire', 's5-bio-moleculaire'),
  ('licence', 'lst-bv', 'S5', 'genetique', 'Génétique', 's5-bio-genetique'),
  ('licence', 'lst-bv', 'S5', 'enzymologie', 'Enzymologie', 's5-bio-enzymologie'),
  ('licence', 'lst-bv', 'S5', 'bioinformatique', 'Introduction à la Bioinformatique', 's5-bio-bioinformatique'),
  ('licence', 'lst-bv', 'S5', 'genie-microbiologique', 'Génie Microbiologique', 's5-bio-microbiologique'),
  ('licence', 'lst-bv', 'S5', 'techniques-biologie', 'Techniques Appliquées à la Biologie', 's5-bio-techniques'),
  ('licence', 'lst-bv', 'S5', 'entrepreneuriat', 'Entrepreneuriat', 's5-entrepreneuriat'),
  ('licence', 'lst-bv', 'S6', 'pfe', 'Projet de Fin d’Études (PFE)', null),

  -- ===== LICENCE (LST) S5 : DIP =====
  ('licence', 'lst-dip', 'S5', 'elements-machines', 'Éléments de Machines', null),
  ('licence', 'lst-dip', 'S5', 'machines-industrielles', 'Machines Industrielles', null),
  ('licence', 'lst-dip', 'S5', 'metrologie-instrumentation', 'Métrologie et Instrumentation', 's5-metrologie-instrumentation'),
  ('licence', 'lst-dip', 'S5', 'cao', 'Conception Assistée par Ordinateur (C.A.O)', null),
  ('licence', 'lst-dip', 'S5', 'procedes-fabrication', 'Procédés de Fabrication Mécanique', null),
  ('licence', 'lst-dip', 'S5', 'maintenance-surete', 'Maintenance Industrielle et Sûreté de Fonctionnement', 's5-maintenance-surete'),
  ('licence', 'lst-dip', 'S5', 'entrepreneuriat', 'Entrepreneuriat', 's5-entrepreneuriat'),
  ('licence', 'lst-dip', 'S6', 'pfe', 'Projet de Fin d’Études (PFE)', null),

  -- ===== LICENCE (LST) S5 : GD (Génie Industriel) =====
  ('licence', 'lst-gd', 'S5', 'gestion-production', 'Gestion de Production', null),
  ('licence', 'lst-gd', 'S5', 'gestion-qualite', 'Gestion de la Qualité', null),
  ('licence', 'lst-gd', 'S5', 'machines-hydrauliques', 'Machines Hydrauliques', null),
  ('licence', 'lst-gd', 'S5', 'machines-thermiques', 'Machines Thermiques', null),
  ('licence', 'lst-gd', 'S5', 'metrologie-instrumentation', 'Métrologie et Instrumentation', 's5-metrologie-instrumentation'),
  ('licence', 'lst-gd', 'S5', 'maintenance-surete', 'Maintenance Industrielle et Sûreté de Fonctionnement', 's5-maintenance-surete'),
  ('licence', 'lst-gd', 'S5', 'entrepreneuriat', 'Entrepreneuriat', 's5-entrepreneuriat'),
  ('licence', 'lst-gd', 'S6', 'pfe', 'Projet de Fin d’Études (PFE)', null),

  -- ===== LICENCE (LST) S5 : GC (Génie Civil) =====
  ('licence', 'lst-gc', 'S5', 'beton-arme', 'Béton Armé', null),
  ('licence', 'lst-gc', 'S5', 'dynamique-parasismique', 'Dynamique et Conception Parasismique des Structures', null),
  ('licence', 'lst-gc', 'S5', 'materiaux-construction', 'Matériaux de Construction', null),
  ('licence', 'lst-gc', 'S5', 'electricite-batiment-revit', 'Électricité du Bâtiment / Revit MEP', null),
  ('licence', 'lst-gc', 'S5', 'mmc-outils-gc', 'Mécanique des Milieux Continus et Outils Techniques en GC', null),
  ('licence', 'lst-gc', 'S5', 'mecanique-sols-geotechnique', 'Mécanique des Sols et Notions de Base de la Géotechnique', null),
  ('licence', 'lst-gc', 'S5', 'resistance-materiaux', 'Résistance des Matériaux', null),
  ('licence', 'lst-gc', 'S6', 'pfe', 'Projet de Fin d’Études (PFE)', null),

  -- ===== LICENCE (LST) S5 : GEN (Génie Énergétique) =====
  ('licence', 'lst-gen', 'S5', 'mecanique-fluides-2', 'Mécanique des Fluides 2', null),
  ('licence', 'lst-gen', 'S5', 'transferts-thermiques-2', 'Transferts Thermiques 2', null),
  ('licence', 'lst-gen', 'S5', 'electricite-industrielle', 'Électricité Industrielle', 's5-electricite-industrielle'),
  ('licence', 'lst-gen', 'S5', 'energies-renouvelables', 'Énergies Renouvelables', null),
  ('licence', 'lst-gen', 'S5', 'science-materiaux', 'Science des Matériaux', null),
  ('licence', 'lst-gen', 'S5', 'ia-systemes-energetiques', 'Intelligence Artificielle Appliquée aux Systèmes Énergétiques', null),
  ('licence', 'lst-gen', 'S5', 'thermodynamique-appliquee', 'Thermodynamique Appliquée', null),
  ('licence', 'lst-gen', 'S6', 'pfe', 'Projet de Fin d’Études (PFE)', null),

  -- ===== LICENCE (LST) S5 : ID (Ingénierie des Données) =====
  ('licence', 'lst-id', 'S5', 'intro-ia', 'Introduction à l’Intelligence Artificielle', null),
  ('licence', 'lst-id', 'S5', 'python-data-science', 'Python pour la Science des Données', null),
  ('licence', 'lst-id', 'S5', 'uml-methodes-agiles', 'Modélisation UML et Méthodes Agiles', null),
  ('licence', 'lst-id', 'S5', 'dev-web-securite', 'Développement Web Dynamique et Sécurité', null),
  ('licence', 'lst-id', 'S5', 'theorie-graphes', 'Théorie des Graphes et Applications', null),
  ('licence', 'lst-id', 'S5', 'systemes-reseaux', 'Systèmes et Réseaux', 's5-systemes-reseaux'),
  ('licence', 'lst-id', 'S5', 'entrepreneuriat', 'Entrepreneuriat', 's5-entrepreneuriat'),
  ('licence', 'lst-id', 'S6', 'pfe', 'Projet de Fin d’Études (PFE)', null),

  -- ===== LICENCE (LST) S5 : IDAI =====
  ('licence', 'lst-idai', 'S5', 'bdd-avancees', 'Modélisation & Bases de Données Avancées', null),
  ('licence', 'lst-idai', 'S5', 'dev-web', 'Développement d’Applications Web', null),
  ('licence', 'lst-idai', 'S5', 'erp', 'Progiciel de Gestion Intégré (ERP)', null),
  ('licence', 'lst-idai', 'S5', 'poo', 'Programmation Orientée Objet', null),
  ('licence', 'lst-idai', 'S5', 'systemes-reseaux', 'Systèmes et Réseaux Informatiques', 's5-systemes-reseaux'),
  ('licence', 'lst-idai', 'S5', 'dev-iot', 'Développement d’Applications IoT', null),
  ('licence', 'lst-idai', 'S5', 'entrepreneuriat', 'Entrepreneuriat', 's5-entrepreneuriat'),
  ('licence', 'lst-idai', 'S6', 'pfe', 'Projet de Fin d’Études (PFE)', null),

  -- ===== LICENCE (LST) S5 : RRN =====
  ('licence', 'lst-rrn', 'S5', 'geophysique-geotechnique', 'Techniques Géophysiques, Géotechniques et Géochimiques', null),
  ('licence', 'lst-rrn', 'S5', 'ressources-naturelles', 'Ressources Naturelles', null),
  ('licence', 'lst-rrn', 'S5', 'soft-skills', 'Soft Skills', null),
  ('licence', 'lst-rrn', 'S5', 'geomatique-sig', 'Géomatique : Télédétection, SIG et Cartographie Numérique', null),
  ('licence', 'lst-rrn', 'S5', 'modelisation-analyse-donnees', 'Modélisation et Analyse de Données', null),
  ('licence', 'lst-rrn', 'S5', 'vulnerabilite-risques', 'Vulnérabilité et Risques', null),
  ('licence', 'lst-rrn', 'S5', 'programmation-avancee', 'Programmation Avancée', null),
  ('licence', 'lst-rrn', 'S6', 'pfe', 'Projet de Fin d’Études (PFE)', null),

  -- ===== LICENCE (LST) S5 : SE (Systèmes Embarqués) =====
  ('licence', 'lst-se', 'S5', 'circuits-logiques-prog', 'Circuits Logiques Programmables', 's5-circuits-logiques-prog'),
  ('licence', 'lst-se', 'S5', 'fonctions-electronique', 'Fonctions de l’Électronique', null),
  ('licence', 'lst-se', 'S5', 'systemes-embarques', 'Systèmes Embarqués', null),
  ('licence', 'lst-se', 'S5', 'os-ihm-embarques', 'Systèmes d’Exploitation et IHM pour Systèmes Embarqués', null),
  ('licence', 'lst-se', 'S5', 'automate-prog-industriel', 'Automate Programmable Industriel', 's5-automate-prog-industriel'),
  ('licence', 'lst-se', 'S5', 'internet-des-objets', 'Internet des Objets (IoT)', null),
  ('licence', 'lst-se', 'S5', 'entrepreneuriat', 'Entrepreneuriat', 's5-entrepreneuriat'),
  ('licence', 'lst-se', 'S6', 'pfe', 'Projet de Fin d’Études (PFE)', null),

  -- ===== LICENCE (LST) S5 : GEL (Génie Électrique) =====
  ('licence', 'lst-gel', 'S5', 'electricite-industrielle', 'Électricité Industrielle', 's5-electricite-industrielle'),
  ('licence', 'lst-gel', 'S5', 'circuits-logiques-prog', 'Circuits Logiques Programmables', 's5-circuits-logiques-prog'),
  ('licence', 'lst-gel', 'S5', 'electronique-systemes', 'Électronique et Systèmes', null),
  ('licence', 'lst-gel', 'S5', 'automate-prog-industriel', 'Automate Programmable Industriel', 's5-automate-prog-industriel'),
  ('licence', 'lst-gel', 'S5', 'electronique-puissance', 'Électronique de Puissance', null),
  ('licence', 'lst-gel', 'S5', 'machines-electriques', 'Machines Électriques', null),
  ('licence', 'lst-gel', 'S5', 'entrepreneuriat', 'Entrepreneuriat', 's5-entrepreneuriat'),
  ('licence', 'lst-gel', 'S6', 'pfe', 'Projet de Fin d’Études (PFE)', null),

  -- ===== LICENCE (LST) S5 : GM & SSD (7 modules chacun, tous partagés) =====
  ('licence', 'lst-gm', 'S5', 'intelligence-artificielle', 'Intelligence Artificielle', 's5-math-ia'),
  ('licence', 'lst-gm', 'S5', 'inference-statistique', 'Inférence Statistique Avancée', 's5-math-inference'),
  ('licence', 'lst-gm', 'S5', 'integration-probabilites', 'Intégration et Probabilités Avancées', 's5-math-integration'),
  ('licence', 'lst-gm', 'S5', 'topologie', 'Topologie', 's5-math-topologie'),
  ('licence', 'lst-gm', 'S5', 'optimisation-graphes', 'Optimisation / Théorie des Graphes', 's5-math-optimisation'),
  ('licence', 'lst-gm', 'S5', 'analyse-donnees-r', 'Analyse de Données Avancées sous R', 's5-math-r'),
  ('licence', 'lst-gm', 'S5', 'entrepreneuriat', 'Entrepreneuriat', 's5-entrepreneuriat'),
  ('licence', 'lst-gm', 'S6', 'pfe', 'Projet de Fin d’Études (PFE)', null),

  ('licence', 'lst-ssd', 'S5', 'intelligence-artificielle', 'Intelligence Artificielle', 's5-math-ia'),
  ('licence', 'lst-ssd', 'S5', 'inference-statistique', 'Inférence Statistique Avancée', 's5-math-inference'),
  ('licence', 'lst-ssd', 'S5', 'integration-probabilites', 'Intégration et Probabilités Avancées', 's5-math-integration'),
  ('licence', 'lst-ssd', 'S5', 'topologie', 'Topologie', 's5-math-topologie'),
  ('licence', 'lst-ssd', 'S5', 'optimisation-graphes', 'Optimisation / Théorie des Graphes', 's5-math-optimisation'),
  ('licence', 'lst-ssd', 'S5', 'analyse-donnees-r', 'Analyse de Données Avancées sous R', 's5-math-r'),
  ('licence', 'lst-ssd', 'S5', 'entrepreneuriat', 'Entrepreneuriat', 's5-entrepreneuriat'),
  ('licence', 'lst-ssd', 'S6', 'pfe', 'Projet de Fin d’Études (PFE)', null),

  -- ===== LICENCE (LST) S5 : GP (Génie des Procédés) =====
  ('licence', 'lst-gp', 'S5', 'calcul-reacteurs', 'Calcul de Réacteurs', null),
  ('licence', 'lst-gp', 'S5', 'traitement-eaux', 'Procédés de Traitement des Eaux', null),
  ('licence', 'lst-gp', 'S5', 'operations-unitaires', 'Opérations Unitaires', null),
  ('licence', 'lst-gp', 'S5', 'materiaux-industrie-chimique', 'Matériaux et Industrie Chimique', null),
  ('licence', 'lst-gp', 'S5', 'hydraulique-thermique-procedes', 'Hydraulique et Thermique Appliquées aux Procédés Industriels', null),
  ('licence', 'lst-gp', 'S5', 'modelisation-regulation', 'Modélisation des Processus et Régulation des Procédés', null),
  ('licence', 'lst-gp', 'S5', 'management-risque', 'Management du Risque', null),
  ('licence', 'lst-gp', 'S6', 'pfe', 'Projet de Fin d’Études (PFE)', null),

  -- ===== LICENCE (LST) S5 : TAC =====
  ('licence', 'lst-tac', 'S5', 'chemoinformatique', 'Chémoinformatique et Modélisation des Processus', null),
  ('licence', 'lst-tac', 'S5', 'chimie-organique-avancee', 'Chimie Organique Avancée', null),
  ('licence', 'lst-tac', 'S5', 'cristallochimie', 'Cristallochimie et Techniques d’Analyses Physicochimiques', null),
  ('licence', 'lst-tac', 'S5', 'methodes-spectroscopiques', 'Méthodes Spectroscopiques', null),
  ('licence', 'lst-tac', 'S5', 'electrochimie', 'Électrochimie et Méthodes Électroanalytiques', null),
  ('licence', 'lst-tac', 'S5', 'chimie-inorganique', 'Chimie Inorganique', null),
  ('licence', 'lst-tac', 'S5', 'entrepreneuriat', 'Entrepreneuriat', 's5-entrepreneuriat'),
  ('licence', 'lst-tac', 'S6', 'pfe', 'Projet de Fin d’Études (PFE)', null),

  -- ===== MASTER (MST) : S4 PFE placeholders ready for Admin module additions =====
  ('master', 'mst-idia', 'S4', 'pfe-master', 'Stage de Fin d’Études / PFE', null),
  ('master', 'mst-sic', 'S4', 'pfe-master', 'Stage de Fin d’Études / PFE', null),
  ('master', 'mst-masa', 'S4', 'pfe-master', 'Stage de Fin d’Études / PFE', null),
  ('master', 'mst-gc', 'S4', 'pfe-master', 'Stage de Fin d’Études / PFE', null),
  ('master', 'mst-genrg', 'S4', 'pfe-master', 'Stage de Fin d’Études / PFE', null),
  ('master', 'mst-sgma', 'S4', 'pfe-master', 'Stage de Fin d’Études / PFE', null),
  ('master', 'mst-biotech', 'S4', 'pfe-master', 'Stage de Fin d’Études / PFE', null),
  ('master', 'mst-iuti', 'S4', 'pfe-master', 'Stage de Fin d’Études / PFE', null);
