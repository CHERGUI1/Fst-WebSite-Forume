import { useEffect, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import {
  getSemesterById,
  getSemestersForCycle,
  getSpecializationById,
  getSubjectsForSemester,
  getCurrentUser,
} from '../data/mockData';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  getActiveProfile,
  getFilieres,
  getSemesterSubjects,
  getSemesterResourceCounts,
  createSubject,
  renameSubject,
  removeSubject,
  updateSubjectSharedGroup,
} from '../lib/supabaseService';
import { FiliereIcon, EmptyStateIllustration, getCycleTheme } from '../components/UiGraphics';

export default function Semester() {
  const { specId, semesterId } = useParams();
  const [searchParams] = useSearchParams();
  const cycleId = searchParams.get('cycle') || 'deust';
  const cycleTheme = getCycleTheme(cycleId);
  const validSemesters = getSemestersForCycle(cycleId);
  const semester = validSemesters.find((item) => item.id === semesterId) || getSemesterById(semesterId);

  const [spec, setSpec] = useState(() => getSpecializationById(specId) || { id: specId, name: specId });
  const [currentUser, setCurrentUser] = useState(() => (
    isSupabaseConfigured ? null : getCurrentUser()
  ));
  const [subjectsList, setSubjectsList] = useState(() => (
    isSupabaseConfigured ? [] : getSubjectsForSemester(specId, semesterId)
  ));
  const [resourceCounts, setResourceCounts] = useState({});
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getActiveProfile()
      .then((profile) => {
        if (active) setCurrentUser(profile);
      })
      .catch(() => {
        if (active) setCurrentUser(null);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoading(true);
      setError('');
      try {
        const [filieres, subjects] = await Promise.all([
          getFilieres(cycleId),
          getSemesterSubjects(cycleId, specId, semesterId),
        ]);
        const counts = await getSemesterResourceCounts(specId, semesterId, subjects);
        if (!active) return;
        const matched = filieres.find((item) => item.id === specId);
        if (matched) setSpec(matched);
        setSubjectsList(subjects);
        setResourceCounts(counts || {});
      } catch (err) {
        console.error('Error loading semester modules:', err);
        if (active) setError('Impossible de charger les modules de ce semestre.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadData();
    return () => {
      active = false;
    };
  }, [cycleId, specId, semesterId]);

  if (!spec || !semester) return <Navigate to="/" replace />;
  if (!validSemesters.some((item) => item.id === semesterId)) {
    return <Navigate to={`/specializations/${specId}?cycle=${cycleId}`} replace />;
  }

  const totalSemesterResources = Object.values(resourceCounts).reduce((sum, n) => sum + n, 0);

  const handleAddSubject = async () => {
    const name = window.prompt('Nom du nouveau module :');
    if (!name || !name.trim()) return;

    const cleanId = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const id = cleanId || `module-${Date.now()}`;

    if (subjectsList.some((s) => s.id === id)) {
      alert('Un module avec un identifiant similaire existe déjà.');
      return;
    }

    try {
      const created = await createSubject(cycleId, specId, semesterId, id, name.trim());
      setSubjectsList((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
    } catch (err) {
      console.error('Error adding subject:', err);
      alert(`Erreur lors de l'ajout du module : ${err.message}`);
    }
  };

  const handleEditSubject = async (e, subjectId, currentName) => {
    e.preventDefault();
    e.stopPropagation();
    const newName = window.prompt('Nouveau nom du module :', currentName);
    if (!newName || !newName.trim() || newName.trim() === currentName) return;

    try {
      await renameSubject(cycleId, specId, semesterId, subjectId, newName.trim());
      setSubjectsList((prev) =>
        prev
          .map((s) => (s.id === subjectId ? { ...s, name: newName.trim() } : s))
          .sort((a, b) => a.name.localeCompare(b.name))
      );
    } catch (err) {
      console.error('Error renaming subject:', err);
      alert(`Erreur lors de la modification : ${err.message}`);
    }
  };

  const handleDeleteSubject = async (e, subjectId, subjectName) => {
    e.preventDefault();
    e.stopPropagation();
    const confirmDelete = window.confirm(
      `Êtes-vous sûr de vouloir supprimer le module "${subjectName}" ?`
    );
    if (!confirmDelete) return;

    try {
      await removeSubject(cycleId, specId, semesterId, subjectId);
      setSubjectsList((prev) => prev.filter((s) => s.id !== subjectId));
    } catch (err) {
      console.error('Error deleting subject:', err);
      alert(`Erreur lors de la suppression : ${err.message}`);
    }
  };

  const handleLinkSharedGroup = async (e, sub) => {
    e.preventDefault();
    e.stopPropagation();
    const input = window.prompt(
      `Groupe partagé (Tronc commun) pour "${sub.name}" :\n(Utilisez le même identifiant sur les modules à partager, ex: deust-analyse-numerique — laissez vide pour dissocier)`,
      sub.sharedGroup || ''
    );
    if (input === null) return;

    try {
      const savedGroup = await updateSubjectSharedGroup(cycleId, specId, semesterId, sub.id, input);
      const updatedList = subjectsList.map((s) => (s.id === sub.id ? { ...s, sharedGroup: savedGroup } : s));
      setSubjectsList(updatedList);
      const freshCounts = await getSemesterResourceCounts(specId, semesterId, updatedList);
      setResourceCounts(freshCounts || {});
    } catch (err) {
      console.error('Error updating shared group:', err);
      alert(`Erreur lors de la mise à jour du groupe partagé : ${err.message}`);
    }
  };

  return (
    <div className="space-y-7 animate-fade-in">
      {/* Header banner */}
      <section className={`relative overflow-hidden bg-gradient-to-br ${cycleTheme.bannerBg} border border-slate-200 dark:border-zinc-700/80 rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4`}>
        <div className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${cycleTheme.accentBar}`} />

        <div className="flex items-start gap-4">
          <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center font-extrabold text-base flex-shrink-0 ${cycleTheme.iconBox}`}>
            {semester.id}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">{semester.name}</h1>
              {!loading && (
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${cycleTheme.badge}`}>
                  {subjectsList.length} module{subjectsList.length > 1 ? 's' : ''}
                  {totalSemesterResources > 0 ? ` • ${totalSemesterResources} fichier${totalSemesterResources > 1 ? 's' : ''}` : ''}
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1 flex items-center gap-1.5">
              <FiliereIcon id={spec.id} name={spec.name} className="w-4 h-4 opacity-70" />
              <span>{spec.name}</span>
            </p>
          </div>
        </div>

        {currentUser?.role === 'admin' && (
          <button
            onClick={handleAddSubject}
            className="px-4 py-2.5 bg-blue-900 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold rounded-xl transition flex items-center gap-1.5 shadow-sm cursor-pointer flex-shrink-0"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/></svg>
            Ajouter un module
          </button>
        )}
      </section>

      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </p>
      )}

      {/* Modules listing */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
            Modules d&apos;études
          </h2>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-20 rounded-2xl bg-slate-200/70 dark:bg-zinc-800" />
            ))}
          </div>
        ) : subjectsList.length === 0 ? (
          <div className="text-center py-12 text-slate-400 dark:text-zinc-500 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-2xl shadow-xs space-y-3">
            <EmptyStateIllustration variant="resources" />
            <p className="text-sm">Aucun module répertorié pour ce semestre.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {subjectsList.map((sub, idx) => {
              const count = resourceCounts[sub.id] || 0;
              return (
                <div
                  key={sub.id}
                  className={`p-4 sm:p-5 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 rounded-2xl flex items-center justify-between gap-3 ${cycleTheme.borderHover} hover:shadow-md hover:-translate-y-0.5 transition-all group`}
                >
                  <Link
                    to={`/specializations/${spec.id}/semesters/${semester.id}/subjects/${sub.id}?cycle=${cycleId}`}
                    className="flex items-center gap-3.5 flex-1 min-w-0"
                  >
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center font-bold text-xs flex-shrink-0 transition ${cycleTheme.iconBox}`}>
                      M{idx + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-slate-800 dark:text-zinc-100 group-hover:text-blue-900 dark:group-hover:text-blue-400 transition truncate text-sm">
                        {sub.name}
                      </h3>
                      <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                        {count > 0 ? (
                          <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${cycleTheme.badge}`}>
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            {count} ressource{count > 1 ? 's' : ''}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 dark:text-zinc-500">
                            Ouvrir le module
                          </span>
                        )}
                        {sub.sharedGroup && (
                          <span
                            title={`Groupe partagé : ${sub.sharedGroup}`}
                            className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                          >
                            Partagé
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>

                  <div className="flex items-center space-x-1.5 flex-shrink-0">
                    {currentUser?.role === 'admin' ? (
                      <>
                        <button
                          onClick={(e) => handleLinkSharedGroup(e, sub)}
                          className={`p-1.5 transition cursor-pointer ${
                            sub.sharedGroup
                              ? 'text-indigo-600 dark:text-indigo-400 hover:text-indigo-800'
                              : 'text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400'
                          }`}
                          title={sub.sharedGroup ? `Groupe partagé : ${sub.sharedGroup}` : 'Lier à un groupe partagé (Tronc commun)'}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"/></svg>
                        </button>
                        <button
                          onClick={(e) => handleEditSubject(e, sub.id, sub.name)}
                          className="p-1.5 text-slate-400 hover:text-blue-900 dark:hover:text-blue-400 transition cursor-pointer"
                          title="Modifier le nom"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                        </button>
                        <button
                          onClick={(e) => handleDeleteSubject(e, sub.id, sub.name)}
                          className="p-1.5 text-slate-400 hover:text-red-600 transition cursor-pointer"
                          title="Supprimer le module"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                        </button>
                      </>
                    ) : (
                      <svg className="w-4 h-4 text-slate-300 dark:text-zinc-600 group-hover:text-blue-700 dark:group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
