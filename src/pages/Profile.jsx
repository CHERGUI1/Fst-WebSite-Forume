import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getCurrentUser,
  logoutUser,
  getUploadedResources,
  approveResource,
  rejectResource,
  getSpecializationById,
  getFilieres as getLocalFilieres,
  resourceCategoryLabels,
} from '../data/mockData';
import {
  getActiveProfile,
  getFilieres,
  signOutUser,
  getUserContributions,
  getPendingUploads,
  approveUpload,
  rejectUpload,
  updateMyAcademicProfile,
  isStaffRole,
} from '../lib/supabaseService';
import { isSupabaseConfigured } from '../lib/supabase';

const semesters = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'];

export default function Profile() {
  const navigate = useNavigate();

  const [currentUser, setCurrentUser] = useState(() => getCurrentUser());
  const [pendingUploads, setPendingUploads] = useState([]);
  const [userContributions, setUserContributions] = useState([]);
  const [allFilieres, setAllFilieres] = useState(() => getLocalFilieres());
  const [filiereName, setFiliereName] = useState('');
  const [loading, setLoading] = useState(true);

  // تحديث الشعبة والمستوى للطالب من الملف الشخصي
  const [editingAcademic, setEditingAcademic] = useState(false);
  const [selectedSpec, setSelectedSpec] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('S1');
  const [savingAcademic, setSavingAcademic] = useState(false);
  const [academicMessage, setAcademicMessage] = useState('');

  const goToAdminUsers = () => navigate('/admin/users');
  const goToAdminUploads = () => navigate('/admin/uploads');

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      const user = isSupabaseConfigured ? await getActiveProfile() : getCurrentUser();

      if (!user) {
        navigate('/auth');
        return;
      }

      setCurrentUser(user);
      setSelectedSpec(user.specialization || 'mip');
      setSelectedLevel(user.level || 'S1');

      try {
        const filieres = await getFilieres();
        setAllFilieres(filieres);
        const matched = filieres.find((f) => f.id === user.specialization);
        if (matched) setFiliereName(matched.name);

        if (isSupabaseConfigured) {
          if (isStaffRole(user.role)) {
            const [pending, contributions] = await Promise.all([
              getPendingUploads(),
              getUserContributions(user.id),
            ]);
            setPendingUploads(pending);
            setUserContributions(contributions);
          } else {
            const contributions = await getUserContributions(user.id);
            setUserContributions(contributions);
          }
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

  const handleSaveAcademic = async (e) => {
    e.preventDefault();
    setSavingAcademic(true);
    setAcademicMessage('');
    try {
      const updated = await updateMyAcademicProfile(selectedSpec, selectedLevel);
      if (updated) {
        setCurrentUser(updated);
        const matched = allFilieres.find((f) => f.id === updated.specialization);
        setFiliereName(matched?.name || updated.specialization);
      }
      setEditingAcademic(false);
      setAcademicMessage('Votre filière et votre semestre ont été mis à jour.');
    } catch (err) {
      alert(`Erreur lors de la mise à jour : ${err.message}`);
    } finally {
      setSavingAcademic(false);
    }
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured) {
      await signOutUser();
    } else {
      logoutUser();
    }
    navigate('/');
    window.location.reload();
  };

  if (!currentUser) return null;

  const specDetail = getSpecializationById(currentUser.specialization);
  const isAdmin = currentUser.role === 'admin';
  const isStaff = isStaffRole(currentUser.role);

  return (
    <div className="max-w-4xl mx-auto space-y-10 py-6">
      {/* كارت معلومات الملف الشخصي */}
      <section className="bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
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
                {semesters.map((sem) => (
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

      {/* مساهمات المستخدم (للطالب وللمشرف المساعد) */}
      {!loading && !isAdmin && (
        <section className="space-y-6">
          <div className="border-b border-slate-200 dark:border-zinc-800 pb-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Mes Contributions</h2>
            <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">
              Suivez l'état des documents que vous avez partagés sur UniShare.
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
                  <div className="min-w-0 pr-4">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-zinc-700 text-slate-600 dark:text-zinc-300 uppercase mr-2">
                      {resourceCategoryLabels[res.category]}
                    </span>
                    <span className="font-semibold text-sm text-slate-800 dark:text-zinc-200 truncate inline-block align-middle max-w-[200px] sm:max-w-md">
                      {res.title}
                    </span>
                    <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1">
                      Partagé le {res.date} • Module: {res.subjectId}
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
    </div>
  );
}
