import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ResourcePreviewModal from '../components/ResourcePreviewModal';
import {
  CycleIcon,
  FiliereIcon,
  CategoryIcon,
  HeroStudyIllustration,
  EmptyStateIllustration,
  getCycleTheme,
  getCategoryTheme,
} from '../components/UiGraphics';
import {
  getFilieres as getLocalFilieres,
  getSemestersForCycle,
  resourceCategoryLabels,
  getUploadedResources,
  getCurrentUser,
} from '../data/mockData';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  getSearchableApprovedResources,
  getRecentApprovedResources,
  getFilieres,
  getAllSubjects,
  saveFiliere,
  removeFiliere,
  getActiveProfile,
  recordResourceView,
} from '../lib/supabaseService';

const cycleLabels = {
  deust: 'DEUST (Tronc Commun)',
  licence: 'Licence (LST - S5 & S6)',
  master: 'Master (MST)',
};

const cycleShortLabels = {
  deust: 'DEUST',
  licence: 'Licence',
  master: 'Master',
};

const cycleDescriptions = {
  deust: '8 filières du nouveau système FSTT (GINFO, MSD, GPHYS, GCHIM, GBIO, GEGEO, GESE, GMSI) — S1 à S4.',
  licence: '15 filières de spécialisation LST et projets de fin d’études (Semestres S5 & S6).',
  master: '8 filières MST d’approfondissement et de recherche (M1 & M2).',
};

const cycleCards = [
  {
    id: 'deust',
    title: 'DEUST',
    subtitle: 'Tronc Commun • S1 à S4',
    description: 'GINFO, MSD, GPHYS, GCHIM, GBIO, GEGEO, GESE et GMSI.',
  },
  {
    id: 'licence',
    title: 'Licence (LST)',
    subtitle: 'Spécialisation • S5 & S6',
    description: 'IDAI, ID, GM, SSD, GEL, SE, DIP, GD, GC, GEN, GP, TAC, BS, BV, RRN.',
  },
  {
    id: 'master',
    title: 'Master (MST)',
    subtitle: 'Approfondissement • M1 & M2',
    description: 'IDIA, SIC, MASA, GC, G.ENRG, SGMA, BIOTECH et IUTI.',
  },
];

const quickSearchSuggestions = ['Analyse 1', 'Algèbre 1', 'Algorithmique', 'Électricité', 'GINFO'];

export default function Home() {
  const { cycleId } = useParams();
  const isCyclePage = Boolean(cycleId);
  const isStudyCyclePage = cycleId === 'deust' || cycleId === 'licence' || cycleId === 'master';
  const cycleLabel = cycleLabels[cycleId] || cycleId?.toUpperCase();
  const activeCycleTheme = getCycleTheme(cycleId);
  const viewedIdsRef = useRef(new Set());

  const [currentUser, setCurrentUser] = useState(() => (
    isSupabaseConfigured ? null : getCurrentUser()
  ));
  const [searchQuery, setSearchQuery] = useState('');
  const [allResources, setAllResources] = useState([]);
  const [recentResources, setRecentResources] = useState([]);
  const [previewResource, setPreviewResource] = useState(null);
  const [allFilieres, setAllFilieres] = useState(() => getLocalFilieres());
  const [allSubjects, setAllSubjects] = useState([]);
  const [filieres, setFilieres] = useState(() => getLocalFilieres(cycleId));
  const [filieresError, setFilieresError] = useState('');

  // حالات نافذة إدارة الشعب (Modal)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add'); // 'add' | 'edit'
  const [editingFiliere, setEditingFiliere] = useState(null);
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formModulesCount, setFormModulesCount] = useState(12);

  // مزامنة حالة المستخدم الحالي
  useEffect(() => {
    let active = true;
    getActiveProfile()
      .then((profile) => {
        if (active) setCurrentUser(profile);
      })
      .catch((error) => {
        console.error('Error loading active profile:', error);
        if (active) setCurrentUser(null);
      });
    return () => {
      active = false;
    };
  }, []);

  // جلب الشعب للطور المحدد
  useEffect(() => {
    let active = true;
    getFilieres(cycleId)
      .then((items) => {
        if (active) {
          setFilieres(items);
          setFilieresError('');
        }
      })
      .catch((error) => {
        console.error('Error loading filières:', error);
        if (active) setFilieresError('Impossible de charger la liste actualisée des filières. Réessayez plus tard.');
      });
    return () => {
      active = false;
    };
  }, [cycleId]);

  // جلب كل الشعب والمواد والموارد المعتمدة للبحث والإحصائيات وآخر الإضافات
  useEffect(() => {
    let isMounted = true;

    const loadCatalogAndResources = async () => {
      try {
        const [loadedFilieres, loadedSubjects, resources, recent] = await Promise.all([
          getFilieres(),
          getAllSubjects(),
          isSupabaseConfigured
            ? getSearchableApprovedResources()
            : Promise.resolve(getUploadedResources().filter((resource) => resource.status === 'approved')),
          isSupabaseConfigured
            ? getRecentApprovedResources(6)
            : Promise.resolve(getUploadedResources().filter((resource) => resource.status === 'approved').slice(0, 6)),
        ]);

        if (isMounted) {
          setAllFilieres(loadedFilieres);
          setAllSubjects(loadedSubjects);
          setAllResources(resources);
          setRecentResources(recent);
        }
      } catch (error) {
        console.error('Error loading searchable catalog:', error);
      }
    };

    loadCatalogAndResources();
    return () => {
      isMounted = false;
    };
  }, []);

  const filiereMap = useMemo(() => {
    const map = new Map();
    allFilieres.forEach((f) => {
      map.set(`${f.cycleId}:${f.id}`, f);
      if (!map.has(f.id)) map.set(f.id, f);
    });
    return map;
  }, [allFilieres]);

  const subjectMap = useMemo(() => {
    const map = new Map();
    allSubjects.forEach((sub) => {
      map.set(`${sub.specId}:${sub.semesterId}:${sub.id}`, sub.name);
      if (!map.has(sub.id)) map.set(sub.id, sub.name);
    });
    return map;
  }, [allSubjects]);

  // اختصار سريع لمواد الطالب المسجّل حسب شعبته ومستواه
  const quickStudentShortcut = useMemo(() => {
    if (!currentUser || !currentUser.specialization || currentUser.role === 'admin') return null;
    const matched = filiereMap.get(currentUser.specialization);
    if (!matched) return null;
    const validSemesters = getSemestersForCycle(matched.cycleId);
    const hasLevel = validSemesters.some((s) => s.id === currentUser.level);
    return {
      filiereName: matched.name,
      cycleId: matched.cycleId,
      cycleLabel: cycleShortLabels[matched.cycleId] || matched.cycleId.toUpperCase(),
      level: hasLevel ? currentUser.level : null,
      to: hasLevel
        ? `/specializations/${matched.id}/semesters/${currentUser.level}?cycle=${matched.cycleId}`
        : `/specializations/${matched.id}?cycle=${matched.cycleId}`,
    };
  }, [currentUser, filiereMap]);

  const enrichedSubjects = useMemo(() => {
    return allSubjects.map((sub) => {
      const spec = filiereMap.get(`${sub.cycleId}:${sub.specId}`) || filiereMap.get(sub.specId);
      return {
        ...sub,
        specName: spec?.name || sub.specId,
      };
    });
  }, [allSubjects, filiereMap]);

  const query = searchQuery.trim().toLowerCase();

  // تصفية النتائج بناءً على نص البحث
  const searchResults = useMemo(() => {
    if (!query) return { specs: [], subjects: [], resources: [] };

    const specs = allFilieres.filter(
      (spec) =>
        spec.name.toLowerCase().includes(query) ||
        (spec.description && spec.description.toLowerCase().includes(query))
    );

    const subjects = enrichedSubjects.filter(
      (sub) =>
        sub.name.toLowerCase().includes(query) ||
        sub.specName.toLowerCase().includes(query)
    );

    const resources = allResources.filter(
      (res) =>
        res.title.toLowerCase().includes(query) ||
        (res.author && res.author.toLowerCase().includes(query)) ||
        (res.channel && res.channel.toLowerCase().includes(query))
    );

    return { specs, subjects, resources };
  }, [query, allFilieres, enrichedSubjects, allResources]);

  const hasResults =
    searchResults.specs.length > 0 ||
    searchResults.subjects.length > 0 ||
    searchResults.resources.length > 0;

  const handleOpenRecentPreview = (res) => {
    setPreviewResource(res);
    if (res?.id && !viewedIdsRef.current.has(res.id)) {
      viewedIdsRef.current.add(res.id);
      recordResourceView(res.id);
      setRecentResources((prev) =>
        prev.map((item) => (item.id === res.id ? { ...item, viewsCount: (item.viewsCount || 0) + 1 } : item))
      );
    }
  };

  // دوال إدارة الشعب للمشرف
  const handleOpenAddModal = () => {
    setModalMode('add');
    setEditingFiliere(null);
    setFormName('');
    setFormDescription('');
    setFormModulesCount(cycleId === 'licence' ? 12 : 24);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (e, filiere) => {
    e.preventDefault();
    e.stopPropagation();
    setModalMode('edit');
    setEditingFiliere(filiere);
    setFormName(filiere.name);
    setFormDescription(filiere.description || '');
    setFormModulesCount(filiere.modulesCount || 12);
    setIsModalOpen(true);
  };

  const handleDeleteFiliere = async (e, filiere) => {
    e.preventDefault();
    e.stopPropagation();
    const confirmed = window.confirm(
      `Êtes-vous sûr de vouloir supprimer la filière "${filiere.name}" ?`
    );
    if (!confirmed) return;

    try {
      await removeFiliere(filiere.id, cycleId);
      setFilieres((prev) => prev.filter((item) => item.id !== filiere.id));
      setAllFilieres((prev) => prev.filter((item) => !(item.id === filiere.id && item.cycleId === cycleId)));
    } catch (err) {
      console.error('Error removing filière:', err);
      alert(`Erreur lors de la suppression: ${err.message}`);
    }
  };

  const handleSaveModal = async (e) => {
    e.preventDefault();
    if (!formName.trim()) {
      alert('Veuillez entrer un nom pour la filière.');
      return;
    }

    const cleanId = formName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const id = modalMode === 'edit' ? editingFiliere.id : cleanId || `filiere-${Date.now()}`;

    const newFiliere = {
      id,
      cycleId: cycleId || 'deust',
      name: formName.trim(),
      description: formDescription.trim(),
      modulesCount: Number(formModulesCount) || 12,
    };

    try {
      await saveFiliere(newFiliere, modalMode === 'edit' ? editingFiliere : null);
      if (modalMode === 'edit') {
        setFilieres((prev) =>
          prev.map((item) => (item.id === editingFiliere.id ? newFiliere : item))
        );
        setAllFilieres((prev) =>
          prev.map((item) => (item.id === editingFiliere.id && item.cycleId === editingFiliere.cycleId ? newFiliere : item))
        );
      } else {
        setFilieres((prev) => [...prev, newFiliere]);
        setAllFilieres((prev) => [...prev, newFiliere]);
      }
      setIsModalOpen(false);
    } catch (err) {
      console.error('Error saving filière:', err);
      alert(`Erreur lors de l'enregistrement: ${err.message}`);
    }
  };

  return (
    <div className="space-y-10 animate-fade-in">
      {!isCyclePage && (
        <>
          {/* Hero Section with subtle dot backdrop & study SVG illustration */}
          <section className="relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-zinc-800 bg-gradient-to-br from-white via-blue-50/40 to-slate-50 dark:from-zinc-800/90 dark:via-zinc-900 dark:to-blue-950/20 p-6 sm:p-10 shadow-xs">
            <div className="pointer-events-none absolute inset-0 bg-uni-dots opacity-55" aria-hidden="true" />
            <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-blue-500/10 dark:bg-blue-500/15 blur-3xl" aria-hidden="true" />

            <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4 text-center lg:text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/70 border border-blue-200/70 dark:border-blue-800/60 text-blue-900 dark:text-blue-300 text-xs font-semibold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>Bibliothèque étudiante collaborative • Accès libre</span>
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
                  Toutes vos ressources académiques au{' '}
                  <span className="bg-gradient-to-r from-blue-900 to-blue-600 dark:from-blue-400 dark:to-sky-300 bg-clip-text text-transparent">
                    même endroit
                  </span>
                  .
                </h1>
                <p className="text-sm sm:text-base text-slate-500 dark:text-zinc-400 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                  Trouvez vos cours, séries de TD, examens corrigés et vidéos en quelques secondes — classés par cycle, filière et semestre.
                </p>

                {/* Search Input */}
                <div className="relative max-w-xl mx-auto lg:mx-0 pt-2">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Rechercher un module, un cours, une spécialité..."
                    className="w-full pl-12 pr-10 py-3.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-2xl shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-900 dark:focus:ring-blue-500 focus:border-transparent transition text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
                  />
                  <div className="absolute left-4 top-[22px] text-slate-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                  </div>
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-4 top-[22px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                      aria-label="Effacer la recherche"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
                    </button>
                  )}
                </div>

                {/* Quick search suggestion chips */}
                {!query && (
                  <div className="flex flex-wrap items-center justify-center lg:justify-start gap-1.5 pt-1">
                    <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500 mr-1">
                      Populaire :
                    </span>
                    {quickSearchSuggestions.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSearchQuery(tag)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white/90 dark:bg-zinc-800/90 border border-slate-200/80 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:border-blue-600 hover:text-blue-900 dark:hover:border-blue-500 dark:hover:text-blue-300 transition cursor-pointer"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Vector illustration (desktop/tablet) */}
              <div className="hidden lg:block lg:col-span-5">
                <HeroStudyIllustration className="w-full max-w-sm mx-auto drop-shadow-sm" />
              </div>
            </div>
          </section>

          {/* نتائج البحث */}
          {query ? (
            <div className="max-w-5xl mx-auto bg-white dark:bg-zinc-800/90 backdrop-blur border border-slate-200 dark:border-zinc-700 rounded-2xl p-5 sm:p-6 shadow-lg space-y-6 text-left transition-all duration-300">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-700 pb-3">
                <h3 className="font-semibold text-slate-800 dark:text-zinc-200">
                  Résultats de recherche pour &laquo; {searchQuery} &raquo;
                </h3>
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-xs text-red-600 dark:text-red-400 font-semibold hover:underline cursor-pointer"
                >
                  Effacer
                </button>
              </div>

              {!hasResults ? (
                <div className="text-center py-8 space-y-3">
                  <EmptyStateIllustration variant="search" />
                  <p className="text-sm font-medium text-slate-600 dark:text-zinc-300">
                    Aucun résultat trouvé pour &laquo; {searchQuery} &raquo;.
                  </p>
                  <p className="text-xs text-slate-400 dark:text-zinc-500">
                    Essayez un autre mot-clé ou parcourez directement les cycles ci-dessous.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {searchResults.specs.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                        Spécialités ({searchResults.specs.length})
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {searchResults.specs.map((spec) => {
                          const cTheme = getCycleTheme(spec.cycleId);
                          return (
                            <Link
                              key={`${spec.cycleId}-${spec.id}`}
                              to={`/specializations/${spec.id}?cycle=${spec.cycleId}`}
                              className="p-3 bg-slate-50 dark:bg-zinc-900/50 border border-slate-100 dark:border-zinc-800 rounded-xl hover:border-blue-900 dark:hover:border-blue-500 hover:bg-slate-100 dark:hover:bg-zinc-900 transition flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className={`w-9 h-9 rounded-lg border flex items-center justify-center flex-shrink-0 ${cTheme.iconBox}`}>
                                  <FiliereIcon id={spec.id} name={spec.name} className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                  <span className="font-semibold text-sm text-slate-800 dark:text-zinc-200 block truncate">
                                    {spec.name}
                                  </span>
                                  <p className="text-xs text-slate-400 dark:text-zinc-500 line-clamp-1">
                                    {spec.description}
                                  </p>
                                </div>
                              </div>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md flex-shrink-0 ${cTheme.badge}`}>
                                {cycleShortLabels[spec.cycleId] || 'Spécialité'}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {searchResults.subjects.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                        Modules / Matières ({searchResults.subjects.length})
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {searchResults.subjects.map((sub) => (
                          <Link
                            key={`${sub.cycleId}-${sub.specId}-${sub.semesterId}-${sub.id}`}
                            to={`/specializations/${sub.specId}/semesters/${sub.semesterId}/subjects/${sub.id}?cycle=${sub.cycleId}`}
                            className="p-3 bg-slate-50 dark:bg-zinc-900/50 border border-slate-100 dark:border-zinc-800 rounded-xl hover:border-blue-900 dark:hover:border-blue-500 hover:bg-slate-100 dark:hover:bg-zinc-900 transition flex items-center justify-between"
                          >
                            <div className="min-w-0 pr-2">
                              <span className="font-semibold text-sm text-slate-800 dark:text-zinc-200 block truncate">
                                {sub.name}
                              </span>
                              <p className="text-[11px] text-slate-400 dark:text-zinc-500 truncate">
                                {sub.specName} ({sub.semesterId})
                              </p>
                            </div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 flex-shrink-0">
                              {sub.semesterId}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.resources.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                        Cours &amp; Documents ({searchResults.resources.length})
                      </h4>
                      <div className="grid grid-cols-1 gap-3">
                        {searchResults.resources.map((res) => {
                          const catTheme = getCategoryTheme(res.category);
                          const categoryLabel = resourceCategoryLabels[res.category] || catTheme.label;
                          const matchedFiliere = filiereMap.get(res.specId);
                          const resourceCycle = matchedFiliere?.cycleId
                            || (['S5', 'S6'].includes(res.semesterId) ? 'licence' : 'deust');
                          const detailPath = `/specializations/${res.specId}/semesters/${res.semesterId}/subjects/${res.subjectId}?cycle=${resourceCycle}`;
                          return (
                            <Link
                              key={`${res.category}-${res.id}`}
                              to={detailPath}
                              className="p-3 bg-slate-50 dark:bg-zinc-900/50 border border-slate-100 dark:border-zinc-800 rounded-xl hover:border-blue-900 dark:hover:border-blue-500 hover:bg-slate-100 dark:hover:bg-zinc-900 transition flex items-center justify-between"
                            >
                              <div className="min-w-0 pr-4">
                                <span className="font-semibold text-sm text-slate-800 dark:text-zinc-200 block truncate">
                                  {res.title}
                                </span>
                                <p className="text-[11px] text-slate-400 dark:text-zinc-500 truncate">
                                  {res.author || res.channel || 'UniShare'}{res.size ? ` • ${res.size}` : ''}
                                </p>
                              </div>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md flex-shrink-0 ${catTheme.badge}`}>
                                {categoryLabel}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-10">
              {/* اختصار مباشر لمواد الطالب المسجّل */}
              {quickStudentShortcut && (
                <Link
                  to={quickStudentShortcut.to}
                  className="flex items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-blue-900 to-blue-700 dark:from-blue-700 dark:to-blue-600 text-white shadow-sm hover:shadow-md transition group"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center flex-shrink-0">
                      <CycleIcon cycleId={quickStudentShortcut.cycleId} className="w-5 h-5 text-white" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] uppercase tracking-wider font-bold text-blue-100 block">
                        Accès rapide • {quickStudentShortcut.cycleLabel}
                      </span>
                      <p className="font-bold text-sm sm:text-base truncate mt-0.5">
                        Mes modules — {quickStudentShortcut.filiereName}
                        {quickStudentShortcut.level ? ` (${quickStudentShortcut.level})` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="text-lg font-bold group-hover:translate-x-1 transition-transform flex-shrink-0">
                    &rarr;
                  </span>
                </Link>
              )}

              {/* بطاقات الوصول السريع للأطوار الثلاثة بتمييز بصري وأيقونات */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                    Parcourir par cycle
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
                  {cycleCards.map((cycle) => {
                    const count = allFilieres.filter((f) => f.cycleId === cycle.id).length;
                    const theme = getCycleTheme(cycle.id);
                    return (
                      <Link
                        key={cycle.id}
                        to={`/cycles/${cycle.id}`}
                        className={`relative overflow-hidden p-5 sm:p-6 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 rounded-2xl ${theme.borderHover} hover:shadow-md hover:-translate-y-0.5 transition-all group flex flex-col justify-between`}
                      >
                        <div className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${theme.accentBar}`} />

                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className={`w-11 h-11 rounded-xl border flex items-center justify-center flex-shrink-0 ${theme.iconBox}`}>
                              <CycleIcon cycleId={cycle.id} className="w-5 h-5" />
                            </div>
                            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${theme.badge}`}>
                              {count} filières
                            </span>
                          </div>

                          <h3 className="font-bold text-lg text-slate-900 dark:text-white mt-4">
                            {cycle.title}
                          </h3>
                          <p className={`text-xs font-semibold mt-0.5 ${theme.text}`}>
                            {cycle.subtitle}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-2.5 leading-relaxed">
                            {cycle.description}
                          </p>
                        </div>

                        <span className={`text-xs font-bold mt-5 inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform ${theme.text}`}>
                          Explorer les filières &rarr;
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>

              {/* أحدث الملفات المضافة (تبث الحياة في الصفحة الرئيسية مع معاينة فورية) */}
              {recentResources.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                        Derniers ajouts validés
                      </h2>
                    </div>
                    <span className="text-xs text-slate-400 dark:text-zinc-500">
                      Cliquez pour ouvrir l&apos;aperçu
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {recentResources.map((res) => {
                      const catTheme = getCategoryTheme(res.category);
                      const matchedSpec = filiereMap.get(res.specId);
                      const matchedSubName = subjectMap.get(`${res.specId}:${res.semesterId}:${res.subjectId}`)
                        || subjectMap.get(res.subjectId)
                        || res.subjectId;
                      return (
                        <button
                          key={res.id}
                          type="button"
                          onClick={() => handleOpenRecentPreview(res)}
                          className={`relative overflow-hidden text-left p-4 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 rounded-2xl ${catTheme.hoverBorder} hover:shadow-md hover:-translate-y-0.5 transition-all group flex flex-col justify-between gap-3 cursor-pointer`}
                        >
                          <div className={`absolute left-0 top-0 bottom-0 w-1 ${catTheme.topBar}`} />

                          <div className="pl-1.5 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${catTheme.badge}`}>
                                <CategoryIcon category={res.category} className="w-3 h-3" />
                                {catTheme.label}
                              </span>
                              <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">
                                {res.semesterId}{matchedSpec ? ` • ${matchedSpec.name.split(' ')[0]}` : ''}
                              </span>
                            </div>

                            <h3 className="font-semibold text-sm text-slate-900 dark:text-white line-clamp-2 group-hover:text-blue-900 dark:group-hover:text-blue-400 transition">
                              {res.title}
                            </h3>
                            <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                              {matchedSubName}
                            </p>
                          </div>

                          <div className="pl-1.5 pt-2.5 border-t border-slate-100 dark:border-zinc-700/60 flex items-center justify-between text-[11px] text-slate-400 dark:text-zinc-500">
                            <span className="truncate pr-2">
                              {res.author || 'UniShare'} • {res.date}
                            </span>
                            <div className="flex items-center gap-2.5 flex-shrink-0">
                              <span className="inline-flex items-center gap-0.5">👍 {res.likesCount || 0}</span>
                              <span className="inline-flex items-center gap-0.5">👁 {res.viewsCount || 0}</span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* شريط الإحصائيات المختصرة بأيقونات واضحة */}
              <section className="grid grid-cols-3 gap-3 sm:gap-5">
                {[
                  {
                    label: 'Spécialités',
                    val: allFilieres.length,
                    color: 'text-blue-900 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50',
                    icon: (
                      <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                    ),
                  },
                  {
                    label: 'Modules',
                    val: allSubjects.length,
                    color: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50',
                    icon: (
                      <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                      </svg>
                    ),
                  },
                  {
                    label: 'Ressources',
                    val: allResources.length,
                    color: 'text-violet-700 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/50',
                    icon: (
                      <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    ),
                  },
                ].map((metric) => (
                  <div
                    key={metric.label}
                    className="p-4 sm:p-5 bg-white dark:bg-zinc-800/80 border border-slate-200/80 dark:border-zinc-700/70 rounded-2xl flex flex-col sm:flex-row items-center sm:items-center justify-center sm:justify-start gap-2.5 sm:gap-4 text-center sm:text-left"
                  >
                    <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${metric.color}`}>
                      {metric.icon}
                    </div>
                    <div>
                      <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-none">
                        {metric.val}
                      </div>
                      <div className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-zinc-400 mt-1">
                        {metric.label}
                      </div>
                    </div>
                  </div>
                ))}
              </section>
            </div>
          )}
        </>
      )}

      {/* عرض الشعب لكل طور (DEUST, Licence, Master) */}
      {isStudyCyclePage && (
        <section className="space-y-6">
          <div className={`relative overflow-hidden rounded-2xl border border-slate-200 dark:border-zinc-700/80 bg-gradient-to-br ${activeCycleTheme.bannerBg} p-6 sm:p-7 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4`}>
            <div className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${activeCycleTheme.accentBar}`} />

            <div className="flex items-start gap-4">
              <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center flex-shrink-0 ${activeCycleTheme.iconBox}`}>
                <CycleIcon cycleId={cycleId} className="w-6 h-6" />
              </div>
              <div>
                <p className={`text-xs uppercase font-bold tracking-wider ${activeCycleTheme.text}`}>
                  {cycleLabel}
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                  Filières &amp; Spécialisations
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1 max-w-xl">
                  {cycleDescriptions[cycleId]}
                </p>
              </div>
            </div>

            {currentUser?.role === 'admin' && (
              <button
                onClick={handleOpenAddModal}
                className="px-4 py-2.5 bg-blue-900 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold rounded-xl transition flex items-center gap-1.5 shadow-sm cursor-pointer flex-shrink-0"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                </svg>
                Ajouter une filière
              </button>
            )}
          </div>

          {filieresError && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
              {filieresError}
            </p>
          )}

          {filieres.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-slate-200 dark:border-zinc-800 rounded-2xl text-slate-400 dark:text-zinc-500 space-y-3">
              <EmptyStateIllustration variant="resources" />
              <p className="text-sm">Aucune filière répertoriée pour ce cycle.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {filieres.map((spec) => (
                <div
                  key={`${spec.cycleId}-${spec.id}`}
                  className={`relative overflow-hidden p-5 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 rounded-2xl ${activeCycleTheme.borderHover} hover:shadow-md hover:-translate-y-0.5 transition-all group flex flex-col justify-between`}
                >
                  <Link
                    to={`/specializations/${spec.id}?cycle=${cycleId}`}
                    className="flex-1 flex flex-col justify-between"
                  >
                    <div>
                      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-3.5 ${activeCycleTheme.iconBox}`}>
                        <FiliereIcon id={spec.id} name={spec.name} className="w-5 h-5" />
                      </div>
                      <div className="flex items-start justify-between gap-2 mb-1.5 pr-10">
                        <h3 className="font-bold text-base text-slate-900 dark:text-white group-hover:text-blue-900 dark:group-hover:text-blue-400 transition">
                          {spec.name}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-zinc-400 line-clamp-3 leading-relaxed">
                        {spec.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-100 dark:border-zinc-700/60">
                      <span className="text-[11px] text-slate-400 dark:text-zinc-500 font-semibold">
                        {spec.modulesCount || 12} modules
                      </span>
                      <span className={`text-xs font-bold group-hover:translate-x-0.5 transition-transform ${activeCycleTheme.text}`}>
                        Ouvrir &rarr;
                      </span>
                    </div>
                  </Link>

                  {/* أزرار الإدارة للمشرف (تعديل وحذف) */}
                  {currentUser?.role === 'admin' && (
                    <div className="absolute top-4 right-4 flex items-center space-x-1 bg-white/90 dark:bg-zinc-800/90 backdrop-blur rounded-lg p-1 border border-slate-200 dark:border-zinc-700 shadow-xs">
                      <button
                        onClick={(e) => handleOpenEditModal(e, spec)}
                        className="p-1 text-slate-400 hover:text-blue-900 dark:hover:text-blue-400 transition cursor-pointer"
                        title="Modifier la filière"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        onClick={(e) => handleDeleteFiliere(e, spec)}
                        className="p-1 text-slate-400 hover:text-red-600 transition cursor-pointer"
                        title="Supprimer la filière"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Modal معاينة فورية للملفات من قسم Derniers ajouts */}
      {previewResource && (
        <ResourcePreviewModal
          resource={previewResource}
          onClose={() => setPreviewResource(null)}
        />
      )}

      {/* Modal نافذة إضافة / تعديل الشعبة للمشرف */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white dark:bg-zinc-800 rounded-3xl p-6 sm:p-8 max-w-md w-full border border-slate-200 dark:border-zinc-700 shadow-2xl space-y-6 animate-fade-in">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-700/60 pb-3">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {modalMode === 'add'
                  ? `Ajouter une filière (${cycleLabels[cycleId] || cycleId})`
                  : 'Modifier la filière'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 uppercase mb-1">
                  Nom de la filière
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Ex: GINFO ou LST IDAI"
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-900 dark:focus:ring-blue-600 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 uppercase mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Brève description de la filière et de ses débouchés..."
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-900 dark:focus:ring-blue-600 text-slate-900 dark:text-white resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 uppercase mb-1">
                  Nombre approximatif de modules
                </label>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={formModulesCount}
                  onChange={(e) => setFormModulesCount(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-900 dark:focus:ring-blue-600 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-zinc-700/60">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-semibold rounded-xl text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-700 transition cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold rounded-xl bg-blue-900 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white transition shadow-sm cursor-pointer"
                >
                  {modalMode === 'add' ? 'Créer la filière' : 'Sauvegarder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
