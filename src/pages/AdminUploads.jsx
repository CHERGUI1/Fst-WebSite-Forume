import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ResourcePreviewModal from '../components/ResourcePreviewModal';
import {
  getUploadedResources,
  approveResource,
  rejectResource,
  deleteUploadedResource,
  getCurrentUser,
  logoutUser,
  resourceCategoryLabels,
} from '../data/mockData';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  getAdminUploads,
  approveUpload,
  rejectUpload,
  deleteUpload,
  updateResourceDetails,
  getActiveProfile,
  signOutUser,
  isStaffRole,
  notifyAuthChanged,
} from '../lib/supabaseService';

const SUPABASE_FREE_QUOTA_MB = 1024;

export default function AdminUploads() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [uploads, setUploads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending'); // 'pending' | 'approved' | 'rejected' | 'all'
  const [previewResource, setPreviewResource] = useState(null);

  // Edit modal state (edit title/category/location before or after approval)
  const [editingUpload, setEditingUpload] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('courses');
  const [editSpecId, setEditSpecId] = useState('');
  const [editSemesterId, setEditSemesterId] = useState('');
  const [editSubjectId, setEditSubjectId] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchUploads = useCallback(async (autoSelectTab = false) => {
    setLoading(true);
    try {
      const items = isSupabaseConfigured ? await getAdminUploads() : getUploadedResources();
      setUploads(items);
      if (autoSelectTab) {
        const hasPending = items.some((item) => item.status === 'pending');
        setStatusFilter(hasPending ? 'pending' : 'all');
      }
    } catch (err) {
      console.error('Error fetching admin uploads:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      const user = isSupabaseConfigured ? await getActiveProfile() : getCurrentUser();
      if (!user || !isStaffRole(user.role)) {
        navigate('/');
        return;
      }
      setCurrentUser(user);
      await fetchUploads(true);
    };

    init();
  }, [fetchUploads, navigate]);

  const counts = useMemo(() => ({
    pending: uploads.filter((u) => u.status === 'pending').length,
    approved: uploads.filter((u) => u.status === 'approved').length,
    rejected: uploads.filter((u) => u.status === 'rejected').length,
    all: uploads.length,
  }), [uploads]);

  const storageStats = useMemo(() => {
    const storedFiles = uploads.filter((u) => Boolean(u.filePath));
    const totalBytes = storedFiles.reduce((acc, u) => acc + (u.fileSizeBytes || 0), 0);
    const totalMb = totalBytes / (1024 * 1024);
    const readyToArchive = storedFiles.filter((u) => u.status === 'approved').length;
    const externalCount = uploads.filter((u) => !u.filePath).length;
    return {
      storedCount: storedFiles.length,
      totalMb,
      percent: Math.min(100, (totalMb / SUPABASE_FREE_QUOTA_MB) * 100),
      readyToArchive,
      externalCount,
    };
  }, [uploads]);

  const filteredUploads = useMemo(() => {
    if (statusFilter === 'all') return uploads;
    return uploads.filter((u) => u.status === statusFilter);
  }, [uploads, statusFilter]);

  const handleApprove = async (id) => {
    try {
      if (isSupabaseConfigured) {
        await approveUpload(id);
      } else {
        approveResource(id);
      }
      await fetchUploads();
    } catch (err) {
      alert(err.message || 'Erreur lors de l’approbation.');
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
      await fetchUploads();
    } catch (err) {
      alert(err.message || 'Erreur lors du rejet.');
    }
  };

  const handleDelete = async (up) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer définitivement cette ressource ?')) {
      try {
        if (isSupabaseConfigured) {
          await deleteUpload(up.id, up.filePath);
        } else {
          deleteUploadedResource(up.id);
        }
        await fetchUploads();
      } catch (err) {
        alert(err.message || 'Erreur lors de la suppression.');
      }
    }
  };

  const openEditModal = (up) => {
    setEditingUpload(up);
    setEditTitle(up.title || '');
    setEditCategory(up.category || 'courses');
    setEditSpecId(up.specId || '');
    setEditSemesterId(up.semesterId || '');
    setEditSubjectId(up.subjectId || '');
  };

  const handleSaveEdit = async (andApprove = false) => {
    if (!editTitle.trim()) {
      alert('Le titre est obligatoire.');
      return;
    }
    setSavingEdit(true);
    try {
      if (isSupabaseConfigured) {
        await updateResourceDetails(editingUpload.id, {
          title: editTitle,
          category: editCategory,
          specId: editSpecId.trim(),
          semesterId: editSemesterId.trim(),
          subjectId: editSubjectId.trim(),
        });
        if (andApprove && editingUpload.status !== 'approved') {
          await approveUpload(editingUpload.id);
        }
      }
      setEditingUpload(null);
      await fetchUploads();
    } catch (err) {
      alert(err.message || 'Erreur lors de la mise à jour.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured) {
      await signOutUser();
    } else {
      logoutUser();
      notifyAuthChanged();
    }
    navigate('/');
  };

  const isAdmin = currentUser?.role === 'admin';

  const statusBadge = (up) => (
    <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border inline-block ${
      up.status === 'approved'
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900'
        : up.status === 'rejected'
        ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900'
        : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900'
    }`}>
      {up.status === 'approved' ? 'Approuvé' : up.status === 'rejected' ? 'Rejeté' : 'En attente'}
    </span>
  );

  const actionButtons = (up) => (
    <div className="flex flex-wrap gap-1.5">
      {up.status === 'pending' && (
        <>
          <button
            onClick={() => handleApprove(up.id)}
            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
          >
            Approuver
          </button>
          <button
            onClick={() => handleReject(up.id)}
            className="px-2.5 py-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-zinc-700 dark:hover:bg-zinc-600 text-slate-800 dark:text-zinc-200 rounded-lg text-xs font-semibold transition cursor-pointer"
          >
            Rejeter
          </button>
        </>
      )}
      {isSupabaseConfigured && (
        <button
          onClick={() => openEditModal(up)}
          className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-700 dark:hover:bg-zinc-600 text-slate-700 dark:text-zinc-200 rounded-lg text-xs font-semibold transition cursor-pointer"
        >
          Modifier
        </button>
      )}
      {up.fileUrl && (
        <button
          onClick={() => setPreviewResource(up)}
          className="px-2.5 py-1.5 bg-blue-900 dark:bg-blue-600 hover:bg-blue-800 dark:hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
        >
          Aperçu
        </button>
      )}
      {isAdmin && (
        <button
          onClick={() => handleDelete(up)}
          className="px-2.5 py-1.5 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
        >
          Supprimer
        </button>
      )}
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto space-y-6 py-4 px-2 sm:px-4">
      <section className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-2xl p-5 sm:p-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Gestion des Téléversements</h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            {isSupabaseConfigured ? 'Connecté au Cloud Supabase' : 'Mode Local'}
            {currentUser?.role === 'moderator' ? ' • Accès Modérateur' : ''}
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="px-4 py-2 rounded-xl bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 font-semibold hover:bg-red-100 dark:hover:bg-red-950/40 text-sm cursor-pointer"
        >
          Se déconnecter
        </button>
      </section>

      {/* مؤشر مساحة التخزين وحالة الأرشفة إلى Google Drive */}
      {isSupabaseConfigured && (
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-2xl space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-500 dark:text-zinc-400">Stockage Supabase</span>
              <span className="font-bold text-slate-800 dark:text-white">
                {storageStats.totalMb.toFixed(1)} / {SUPABASE_FREE_QUOTA_MB} Mo
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 dark:bg-zinc-700 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${storageStats.percent > 80 ? 'bg-red-600' : 'bg-blue-900 dark:bg-blue-500'}`}
                style={{ width: `${Math.max(2, storageStats.percent)}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400 dark:text-zinc-500">
              {storageStats.storedCount} fichier(s) hébergé(s) sur Supabase
            </p>
          </div>

          <div className="p-4 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-2xl">
            <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">À archiver vers Drive</span>
            <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
              {storageStats.readyToArchive}
            </p>
            <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-0.5">
              Fichiers approuvés encore dans Supabase Storage
            </p>
          </div>

          <div className="p-4 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-2xl">
            <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">Liens externes / Drive</span>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {storageStats.externalCount}
            </p>
            <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-0.5">
              0 Mo consommés sur Supabase
            </p>
          </div>
        </section>
      )}

      {/* تبويبات التصفية */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'pending', label: 'En attente', count: counts.pending },
          { id: 'approved', label: 'Approuvés', count: counts.approved },
          { id: 'rejected', label: 'Rejetés', count: counts.rejected },
          { id: 'all', label: 'Tous', count: counts.all },
        ].map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                active
                  ? 'bg-blue-900 dark:bg-blue-600 text-white'
                  : 'bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${active ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-zinc-700 text-slate-500 dark:text-zinc-400'}`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* عرض بطاقات مريح للهاتف */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          <div className="text-center py-8 text-slate-400 dark:text-zinc-500">Chargement...</div>
        ) : filteredUploads.length === 0 ? (
          <div className="text-center py-8 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-2xl text-slate-400">
            Aucun téléversement dans cette catégorie.
          </div>
        ) : (
          filteredUploads.map((up) => (
            <article key={up.id} className="p-4 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-2xl space-y-3 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-sm text-slate-900 dark:text-white">{up.title}</p>
                  <p className="text-xs text-slate-400 dark:text-zinc-500 mt-0.5">
                    {up.specId} • {up.semesterId} • {up.subjectId}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
                    {resourceCategoryLabels[up.category] || up.category} • Par {up.author} • {up.size}
                  </p>
                </div>
                {statusBadge(up)}
              </div>
              {up.status === 'rejected' && up.rejectionReason && (
                <p className="text-xs text-red-600 dark:text-red-400 italic">Motif: {up.rejectionReason}</p>
              )}
              <div className="pt-2 border-t border-slate-100 dark:border-zinc-700/60">
                {actionButtons(up)}
              </div>
            </article>
          ))
        )}
      </div>

      {/* عرض جدول للحاسوب */}
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 dark:border-zinc-700/80 bg-white dark:bg-zinc-800 shadow-sm">
        <table className="w-full table-auto">
          <thead className="bg-slate-50 dark:bg-zinc-900/30">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500 dark:text-zinc-400">Document</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500 dark:text-zinc-400">Auteur</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500 dark:text-zinc-400">Catégorie</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500 dark:text-zinc-400">Statut</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500 dark:text-zinc-400">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="5" className="text-center py-8 text-slate-400 dark:text-zinc-500">
                  Chargement des ressources...
                </td>
              </tr>
            ) : filteredUploads.length === 0 ? (
              <tr>
                <td colSpan="5" className="text-center py-8 text-slate-400 dark:text-zinc-500">
                  Aucun téléversement trouvé.
                </td>
              </tr>
            ) : (
              filteredUploads.map((up) => (
                <tr key={up.id} className="border-t border-slate-200 dark:border-zinc-700/60">
                  <td className="px-4 py-3 text-sm text-slate-800 dark:text-zinc-200 font-medium">
                    <div>{up.title}</div>
                    <div className="text-xs text-slate-400 dark:text-zinc-500">
                      {up.specId} • {up.semesterId} • {up.subjectId} • {up.size}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600 dark:text-zinc-400">{up.author}</td>
                  <td className="px-4 py-3 text-xs font-semibold uppercase text-slate-600 dark:text-zinc-400">
                    {resourceCategoryLabels[up.category] || up.category}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {statusBadge(up)}
                    {up.status === 'rejected' && up.rejectionReason && (
                      <div className="text-xs text-red-600 dark:text-red-400 mt-1 italic">Motif: {up.rejectionReason}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm">{actionButtons(up)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* نافذة تعديل بيانات الملف قبل أو بعد القبول */}
      {editingUpload && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          onClick={() => setEditingUpload(null)}
        >
          <div
            className="bg-white dark:bg-zinc-800 rounded-2xl p-6 max-w-md w-full border border-slate-200 dark:border-zinc-700 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-zinc-700 pb-2">
              <h3 className="font-bold text-base text-slate-900 dark:text-white">Modifier le document</h3>
              <button onClick={() => setEditingUpload(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 uppercase mb-1">Titre</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 uppercase mb-1">Catégorie</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    disabled={editingUpload.category === 'youtube'}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-sm text-slate-900 dark:text-white disabled:opacity-60"
                  >
                    <option value="courses">Cours</option>
                    <option value="td">TD</option>
                    <option value="exams">Examen</option>
                    {editingUpload.category === 'youtube' && <option value="youtube">Vidéo YouTube</option>}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 uppercase mb-1">Semestre</label>
                  <select
                    value={editSemesterId}
                    onChange={(e) => setEditSemesterId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-sm text-slate-900 dark:text-white"
                  >
                    {['S1', 'S2', 'S3', 'S4', 'S5', 'S6'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 uppercase mb-1">Filière (ID)</label>
                  <input
                    type="text"
                    value={editSpecId}
                    onChange={(e) => setEditSpecId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 uppercase mb-1">Module (ID)</label>
                  <input
                    type="text"
                    value={editSubjectId}
                    onChange={(e) => setEditSubjectId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100 dark:border-zinc-700">
              <button
                type="button"
                onClick={() => setEditingUpload(null)}
                className="px-3.5 py-2 text-xs font-semibold rounded-xl text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-700"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => handleSaveEdit(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-blue-900 dark:bg-blue-600 text-white hover:bg-blue-800 disabled:opacity-60"
              >
                Enregistrer
              </button>
              {editingUpload.status !== 'approved' && (
                <button
                  type="button"
                  disabled={savingEdit}
                  onClick={() => handleSaveEdit(true)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-60"
                >
                  Enregistrer & Approuver
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <ResourcePreviewModal resource={previewResource} onClose={() => setPreviewResource(null)} />
    </div>
  );
}
