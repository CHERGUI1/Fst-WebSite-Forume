import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ResourcePreviewModal from '../components/ResourcePreviewModal';
import {
  getCurrentUser,
  logoutUser,
  getUploadedResources,
  approveResource,
  rejectResource,
  getSpecializationById,
  getSemestersForCycle,
  getFilieres as getLocalFilieres,
  resourceCategoryLabels,
} from '../data/mockData';
import {
  getActiveProfile,
  getFilieres,
  getSemesterSubjects,
  signOutUser,
  getUserContributions,
  getUserBookmarks,
  toggleResourceBookmark,
  getPendingUploads,
  approveUpload,
  rejectUpload,
  updateMyAcademicProfile,
  isStaffRole,
  notifyAuthChanged,
} from '../lib/supabaseService';
import { isSupabaseConfigured } from '../lib/supabase';

function getContributorBadge(approvedCount, totalLikes) {
  if (approvedCount >= 15 || totalLikes >= 25) {
    return { label: 'Top Contributeur', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800' };
  }
  if (approvedCount >= 5 || totalLikes >= 10) {
    return { label: 'Contributeur Actif', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800' };
  }
  if (approvedCount >= 1) {
    return { label: 'Contributeur', cls: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-800' };
  }
  return null;
}

export default function Profile() {
  const navigate = useNavigate();

  const [currentUser, setCurrentUser] = useState(() => getCurrentUser());
  const [pendingUploads, setPendingUploads] = useState([]);
  const [userContributions, setUserContributions] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [myModules, setMyModules] = useState([]);
  const [myCycleId, setMyCycleId] = useState('deust');
  const [allFilieres, setAllFilieres] = useState(() => getLocalFilieres());
  const [filiereName, setFiliereName] = useState('');
  const [loading, setLoading] = useState(true);
  const [previewResource, setPreviewResource] = useState(null);

  // تحديث الشعبة والمستوى للطالب من الملف الشخصي
  const [editingAcademic, setEditingAcademic] = useState(false);
  const [selectedSpec, setSelectedSpec] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('S1');
  const [savingAcademic, setSavingAcademic] = useState(false);
  const [academicMessage, setAcademicMessage] = useState('');

  const goToAdminUsers = () => navigate('/admin/users');
  const goToAdminUploads = () => navigate('/admin/uploads');

  const loadAcademicModules = async (filieresList, specId, level) => {
    const matched = filieresList.find((f) => f.id === specId);
    if (!matched) {
      setMyModules([]);
      return;
    }
    setFiliereName(matched.name);
    setMyCycleId(matched.cycleId);
    const validSemesters = getSemestersForCycle(matched.cycleId);
    if (validSemesters.some((s) => s.id === level)) {
      const subs = await getSemesterSubjects(matched.cycleId, specId, level);
      setMyModules(subs);
    } else {
      setMyModules([]);
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      const user = isSupabaseConfigured ? await getActiveProfile() : getCurrentUser();

      if (!user) {
        navigate('/auth');
        return;
      }

      setCurrentUser(user);
      setSelectedSpec(user.specialization || 'ginfo');
      setSelectedLevel(user.level || 'S1');

      try {
        const filieres = await getFilieres();
        setAllFilieres(filieres);
        await loadAcademicModules(filieres, user.specialization, user.level);

        if (isSupabaseConfigured) {
          const [contributions, savedBookmarks, pending] = await Promise.all([
            getUserContributions(user.id),
            getUserBookmarks(),
            isStaffRole(user.role) ? getPendingUploads() : Promise.resolve([]),
          ]);
          setUserContributions(contributions);
          setBookmarks(savedBookmarks);
          setPendingUploads(pending);
        } else {
          if (isStaffRole(user.role)) {
            setPendingUploads(getUploadedResources().filter((r) => r.status === 'pending'));
          } else {
            setUserContributions(getUploadedResources().filter((r) => r.author === user.username));
          }
        }
      } catch (err) {
        console.error('Error loading profile data:', err);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [navigate]);

  const contributionStats = useMemo(() => {
    const approved = userContributions.filter((r) => r.status === 'approved');
    const totalLikes = approved.reduce((sum, r) => sum + (r.likesCount || 0), 0);
    const totalViews = approved.reduce((sum, r) => sum + (r.viewsCount || 0), 0);
    return {
      approvedCount: approved.length,
      totalLikes,
      totalViews,
      badge: getContributorBadge(approved.length, totalLikes),
    };
  }, [userContributions]);

  const refreshPending = async () => {
    try {
      if (isSupabaseConfigured) {
        const pending = await getPendingUploads();
        setPendingUploads(pending);
      } else {
        setPendingUploads(getUploadedResources().filter((r) => r.status === 'pending'));
      }
    } catch (err) {
      console.error('Error refreshing pending:', err);
    }
  };

  const handleApprove = async (id) => {
    try {
      if (isSupabaseConfigured) {
        await approveUpload(id);
      } else {
        approveResource(id);
      }
      await refreshPending();
    } catch (err) {
      console.error('Error approving:', err);
      alert(`Erreur: ${err.message}`);
    }
  };

  const handleReject = async (id) => {
    const reason = window.prompt('Motif du refus (optionnel) :') || '';
    try {
      if (isSupabaseConfigured) {
        await rejectUpload(id, reason);
      } else {
        rejectResource(id, reason);
      }
      await refreshPending();
    } catch (err) {
      console.error('Error rejecting:', err);
      alert(`Erreur: ${err.message}`);
    }
  };

  const handleRemoveBookmark = async (resourceId) => {
    setBookmarks((prev) => prev.filter((item) => item.id !== resourceId));
    try {
      await toggleResourceBookmark(resourceId, true);
    } catch (err) {
      console.error('Error removing bookmark:', err);
    }
  };

  const handleSaveAcademic = async (e) => {
    e.preventDefault();
    setSavingAcademic(true);
    setAcademicMessage('');
    try {
      const updated = await updateMyAcademicProfile(selectedSpec, selectedLevel);
      if (updated) {
        setCurrentUser(updated);
        await loadAcademicModules(allFilieres, updated.specialization, updated.level);
      }
      setEditingAcademic(false);
      setAcademicMessage('Votre filière et votre semestre ont été mis à jour.');
    } catch (err) {
      alert(`Erreur lors de la mise à jour : ${err.message}`);
    } finally {
      setSavingAcademic(false);
    }
  };

  const availableAcademicSemesters = useMemo(() => {
    const matched = allFilieres.find((f) => f.id === selectedSpec);
    const cycleId = matched?.cycleId || 'deust';
    return getSemestersForCycle(cycleId).map((s) => s.id);
  }, [allFilieres, selectedSpec]);

  useEffect(() => {
    if (availableAcademicSemesters.length > 0 && !availableAcademicSemesters.includes(selectedLevel)) {
      setSelectedLevel(availableAcademicSemesters[0]);
    }
  }, [availableAcademicSemesters, selectedLevel]);

  const handleLogout = async () => {
    if (isSupabaseConfigured) {
      await signOutUser();
    } else {
      logoutUser();
      notifyAuthChanged();
    }
    navigate('/');
  };

  if (!currentUser) return null;

  const specDetail = getSpecializationById(currentUser.specialization);
  const isAdmin = currentUser.role === 'admin';
  const isStaff = isStaffRole(currentUser.role);

  return (
    <div className="max-w-4xl mx-auto space-y-10 py-6">
      {/* كارت معلومات الملف الشخصي */}
      <section className="bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-950 flex items-center justify-center text-blue-900 dark:text-blue-400 font-extrabold text-2xl">
              {currentUser.username.substring(0, 2).toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                {currentUser.username}
                {isAdmin && (
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900">
                    Administrateur
                  </span>
                )}
                {currentUser.role === 'moderator' && (
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-900">
                    Modérateur
                  </span>
                )}
                {!isAdmin && contributionStats.badge && (
                  <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${contributionStats.badge.cls}`}>
                    {contributionStats.badge.label}
                  </span>
                )}
              </h2>
              <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">
                {isAdmin
                  ? 'Administration complète de la plateforme'
                  : `Filière: ${filiereName || specDetail?.name || 'Générale'} • Semestre: ${currentUser.level}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {!isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setEditingAcademic(!editingAcademic);
                  setAcademicMessage('');
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-700 text-slate-700 dark:text-zinc-200 font-semibold hover:bg-slate-200 dark:hover:bg-zinc-600 transition text-sm cursor-pointer"
              >
                {editingAcademic ? 'Fermer' : 'Changer de filière / semestre'}
              </button>
            )}
            <button
              onClick={handleLogout}
              className="px-4 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 font-semibold hover:bg-red-100 dark:hover:bg-red-950/40 transition text-sm cursor-pointer border border-red-100 dark:border-red-900/50"
            >
              Se déconnecter
            </button>
          </div>
        </div>

        {/* إحصائيات فضاء الطالب (UniSpace) */}
        <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-100 dark:border-zinc-700/60 text-center">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-900/50">
            <div className="text-lg sm:text-xl font-bold text-amber-600 dark:text-amber-400">{bookmarks.length}</div>
            <div className="text-[11px] text-slate-500 dark:text-zinc-400">Favoris</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-900/50">
            <div className="text-lg sm:text-xl font-bold text-blue-900 dark:text-blue-400">{contributionStats.approvedCount}</div>
            <div className="text-[11px] text-slate-500 dark:text-zinc-400">Publiés</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-900/50">
            <div className="text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400">{contributionStats.totalLikes}</div>
            <div className="text-[11px] text-slate-500 dark:text-zinc-400">Votes « Utile »</div>
          </div>
        </div>

        {academicMessage && (
          <p className="text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-xl px-3 py-2">
            {academicMessage}
          </p>
        )}

        {/* نموذج تحديث الشعبة والسداسي للطالب */}
        {editingAcademic && !isAdmin && (
          <form onSubmit={handleSaveAcademic} className="pt-4 border-t border-slate-100 dark:border-zinc-700/60 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 uppercase mb-1">
                Nouvelle filière
              </label>
              <select
                value={selectedSpec}
                onChange={(e) => setSelectedSpec(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-sm text-slate-900 dark:text-white"
              >
                {allFilieres.map((f) => (
                  <option key={`${f.cycleId}-${f.id}`} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 uppercase mb-1">
                Semestre actuel
              </label>
              <select
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-sm text-slate-900 dark:text-white"
              >
                {availableAcademicSemesters.map((sem) => (
                  <option key={sem} value={sem}>{sem}</option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={savingAcademic}
              className="px-4 py-2 rounded-xl bg-blue-900 dark:bg-blue-600 hover:bg-blue-800 dark:hover:bg-blue-500 text-white font-semibold text-sm transition cursor-pointer disabled:opacity-60"
            >
              {savingAcademic ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </form>
        )}
      </section>

      {loading && (
        <div className="text-center py-8 text-slate-400 dark:text-zinc-500">
          Chargement...
        </div>
      )}

      {/* لوحة تحكم الإدارة / الإشراف (Admin & Moderator Panel) */}
      {!loading && isStaff && (
        <section className="space-y-6">
          <div className="border-b border-slate-200 dark:border-zinc-800 pb-2">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              {isAdmin ? 'Administration de la Plateforme' : 'Espace Modération'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">
              {isAdmin
                ? "Gérez les filières, les comptes d'utilisateurs et modérez les fichiers soumis."
                : 'Validez les documents proposés par les étudiants.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {isAdmin && (
              <>
                <button
                  onClick={() => navigate('/admin/filieres')}
                  className="flex items-center justify-between p-5 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 rounded-2xl shadow-sm hover:shadow-md hover:border-blue-500 dark:hover:border-blue-500 transition text-left cursor-pointer group"
                >
                  <div>
                    <h3 className="font-bold text-slate-800 dark:text-zinc-100 group-hover:text-blue-600 text-lg">Gestion des filières</h3>
                    <p className="text-sm text-slate-500 mt-1">Ajouter, modifier ou supprimer les filières</p>
                  </div>
                  <span className="font-bold text-xl text-slate-400">&rarr;</span>
                </button>
                <button
                  onClick={goToAdminUsers}
                  className="flex items-center justify-between p-5 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 rounded-2xl shadow-sm hover:shadow-md hover:border-blue-500 dark:hover:border-blue-500 transition text-left cursor-pointer group"
                >
                  <div>
                    <h3 className="font-bold text-slate-800 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 text-lg">
                      Gestion des comptes
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">
                      Modifier les rôles et permissions des utilisateurs
                    </p>
                  </div>
                  <span className="text-slate-400 dark:text-zinc-500 group-hover:text-blue-500 dark:group-hover:text-blue-400 transition font-bold text-xl">&rarr;</span>
                </button>
              </>
            )}

            <button
              onClick={goToAdminUploads}
              className="flex items-center justify-between p-5 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 rounded-2xl shadow-sm hover:shadow-md hover:border-blue-500 dark:hover:border-blue-500 transition text-left cursor-pointer group"
            >
              <div>
                <h3 className="font-bold text-slate-800 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 text-lg">
                  Gestion des téléversements
                </h3>
                <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">
                  Prévisualiser, modifier, approuver ou rejeter les ressources
                </p>
              </div>
              <span className="text-slate-400 dark:text-zinc-500 group-hover:text-blue-500 dark:group-hover:text-blue-400 transition font-bold text-xl">&rarr;</span>
            </button>
          </div>

          <div className="border-b border-slate-200 dark:border-zinc-800 pt-6 pb-2">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Modération rapide ({pendingUploads.length})
            </h3>
          </div>

          {pendingUploads.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 dark:bg-zinc-800/30 border border-dashed border-slate-200 dark:border-zinc-800 rounded-2xl text-slate-400">
              Aucune ressource en attente de modération.
            </div>
          ) : (
            <div className="space-y-4">
              {pendingUploads.map((res) => (
                <div
                  key={res.id}
                  className="p-5 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:shadow-sm transition"
                >
                  <div className="space-y-1.5 min-w-0 pr-4">
                    <div className="flex items-center space-x-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-300 uppercase">
                        {resourceCategoryLabels[res.category] || 'Document'}
                      </span>
                      <span className="text-[10px] font-medium text-slate-400 dark:text-zinc-500">
                        Proposé par {res.author} le {res.date}
                      </span>
                    </div>
                    <h3 className="font-bold text-slate-800 dark:text-zinc-100 truncate text-base">
                      {res.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-zinc-400">
                      Module: <span className="font-semibold">{res.subjectId}</span> ({res.semesterId} - {res.specId})
                    </p>
                  </div>

                  <div className="flex items-center gap-3 w-full md:w-auto">
                    <button
                      onClick={() => handleApprove(res.id)}
                      className="flex-1 md:flex-none px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition text-xs cursor-pointer shadow-sm"
                    >
                      Approuver
                    </button>
                    <button
                      onClick={() => handleReject(res.id)}
                      className="flex-1 md:flex-none px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-700 dark:hover:bg-zinc-600 text-slate-700 dark:text-zinc-200 font-semibold transition text-xs cursor-pointer border border-slate-200 dark:border-zinc-600"
                    >
                      Rejeter
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* موادي الحالية (اختصار مباشر للوحدات في UniSpace) */}
      {!loading && !isAdmin && myModules.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 pb-2">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Mes Modules ({currentUser.level})
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                Accès direct aux matières de votre semestre actuel ({filiereName}).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {myModules.map((sub) => (
              <Link
                key={sub.id}
                to={`/specializations/${currentUser.specialization}/semesters/${currentUser.level}/subjects/${sub.id}?cycle=${myCycleId}`}
                className="p-4 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 rounded-xl hover:border-blue-900 dark:hover:border-blue-500 hover:shadow-sm transition flex items-center justify-between gap-2 group"
              >
                <span className="font-semibold text-sm text-slate-800 dark:text-zinc-200 group-hover:text-blue-900 dark:group-hover:text-blue-400 truncate">
                  {sub.name}
                </span>
                <span className="text-slate-400 group-hover:text-blue-900 dark:group-hover:text-blue-400 text-xs flex-shrink-0">&rarr;</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* المفضلة / الملفات المحفوظة للمراجعة (Mes Favoris) */}
      {!loading && isSupabaseConfigured && (
        <section className="space-y-4">
          <div className="border-b border-slate-200 dark:border-zinc-800 pb-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Mes Favoris ({bookmarks.length})
            </h2>
            <p className="text-sm text-slate-500 dark:text-zinc-400 mt-0.5">
              Vos cours, résumés et examens enregistrés pour réviser rapidement.
            </p>
          </div>

          {bookmarks.length === 0 ? (
            <div className="text-center py-8 bg-slate-50 dark:bg-zinc-800/30 border border-dashed border-slate-200 dark:border-zinc-800 rounded-2xl text-xs sm:text-sm text-slate-400">
              Aucun favori enregistré. Cliquez sur l’icône marque-page d’un document pour le retrouver ici.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {bookmarks.map((res) => (
                <div
                  key={res.id}
                  onClick={() => setPreviewResource(res)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPreviewResource(res);
                    }
                  }}
                  className="p-4 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 hover:border-blue-900/50 dark:hover:border-blue-500/60 rounded-xl flex items-center justify-between gap-3 cursor-pointer transition group"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-300 uppercase">
                        {resourceCategoryLabels[res.category] || 'Doc'}
                      </span>
                      <span className="text-[11px] text-slate-400 dark:text-zinc-500 truncate">
                        {res.subjectId} ({res.semesterId})
                      </span>
                    </div>
                    <h3 className="font-semibold text-sm text-slate-800 dark:text-zinc-100 group-hover:text-blue-900 dark:group-hover:text-blue-400 truncate mt-1.5">
                      {res.title}
                    </h3>
                    <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-0.5">
                      👍 {res.likesCount || 0} • 👁 {res.viewsCount || 0} • {res.size}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveBookmark(res.id);
                    }}
                    title="Retirer des favoris"
                    className="p-2 rounded-lg text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition flex-shrink-0 cursor-pointer"
                  >
                    <svg className="w-4 h-4" fill="currentColor" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* مساهمات المستخدم */}
      {!loading && !isAdmin && (
        <section className="space-y-6">
          <div className="border-b border-slate-200 dark:border-zinc-800 pb-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Mes Contributions</h2>
            <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">
              Suivez l'état et l'impact des documents que vous avez partagés sur UniShare.
            </p>
          </div>

          {userContributions.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 dark:bg-zinc-800/30 border border-dashed border-slate-200 dark:border-zinc-800 rounded-2xl text-slate-400">
              Vous n'avez pas encore partagé de ressources. Vos contributions aideront vos pairs !
            </div>
          ) : (
            <div className="space-y-3">
              {userContributions.map((res) => (
                <div
                  key={res.id}
                  className="p-4 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 rounded-xl flex justify-between items-center gap-3"
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-zinc-700 text-slate-600 dark:text-zinc-300 uppercase flex-shrink-0">
                        {resourceCategoryLabels[res.category]}
                      </span>
                      <span className="font-semibold text-sm text-slate-800 dark:text-zinc-200 truncate">
                        {res.title}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1">
                      Partagé le {res.date} • Module: {res.subjectId}
                      {res.status === 'approved' ? ` • 👍 ${res.likesCount || 0} • 👁 ${res.viewsCount || 0}` : ''}
                    </p>
                    {res.status === 'rejected' && res.rejectionReason && (
                      <p className="text-xs text-red-600 dark:text-red-400 mt-1 italic">
                        Motif du refus : {res.rejectionReason}
                      </p>
                    )}
                  </div>

                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full border flex-shrink-0 ${
                      res.status === 'approved'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900'
                        : res.status === 'rejected'
                        ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900'
                        : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900'
                    }`}
                  >
                    {res.status === 'approved' ? 'En ligne' : res.status === 'rejected' ? 'Rejeté' : 'En attente'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <ResourcePreviewModal resource={previewResource} onClose={() => setPreviewResource(null)} />
    </div>
  );
}
