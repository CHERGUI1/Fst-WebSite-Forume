import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ResourceCard from '../components/ResourceCard';
import ResourcePreviewModal from '../components/ResourcePreviewModal';
import {
  CategoryIcon,
  EmptyStateIllustration,
  getCategoryTheme,
  getCycleTheme,
} from '../components/UiGraphics';
import { extractYouTubeVideoId } from '../lib/previewUtils';
import {
  getSemesterById,
  getSemestersForCycle,
  getSubjectById,
  getCurrentUser,
  getApprovedResources,
  approveResource,
  addUploadedResource,
  getSubjectComments,
  addSubjectComment,
} from '../data/mockData';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  uploadResource as uploadToSupabase,
  getSubjectApprovedResources,
  fetchSubjectComments,
  postSubjectComment,
  deleteSubjectComment,
  getActiveProfile,
  getFilieres,
  getSemesterSubjects,
  getUserLikedResourceIds,
  getUserBookmarkedResourceIds,
  toggleResourceLike,
  toggleResourceBookmark,
  recordResourceView,
  isStaffRole,
} from '../lib/supabaseService';

export default function Subject() {
  const params = useParams();
  const subjectKey = `${params.specId}-${params.semesterId}-${params.subjectId}`;
  return <SubjectContent key={subjectKey} {...params} />;
}

function SubjectContent({ specId, semesterId, subjectId }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const viewedIdsRef = useRef(new Set());
  const cycleId = searchParams.get('cycle') || 'deust';
  const validSemesters = getSemestersForCycle(cycleId);
  const semester = validSemesters.find((item) => item.id === semesterId) || getSemesterById(semesterId);

  const [subject, setSubject] = useState(() => getSubjectById(specId, semesterId, subjectId) || null);
  const [loadingSubject, setLoadingSubject] = useState(isSupabaseConfigured);
  const [filiereLabels, setFiliereLabels] = useState({});

  const [currentUser, setCurrentUser] = useState(() => (
    isSupabaseConfigured ? null : getCurrentUser()
  ));
  const [approvedUploads, setApprovedUploads] = useState(() => (
    isSupabaseConfigured ? [] : getApprovedResources(subjectId)
  ));
  const [comments, setComments] = useState(() => (
    isSupabaseConfigured ? [] : getSubjectComments(subjectId)
  ));
  const [loadingResources, setLoadingResources] = useState(isSupabaseConfigured);

  // تبويب التصفية السريعة، الترتيب، المفضلة، والإعجابات
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'courses' | 'td' | 'exams' | 'youtube'
  const [sortBy, setSortBy] = useState('recent'); // 'recent' | 'popular'
  const [previewResource, setPreviewResource] = useState(null);
  const [likedIds, setLikedIds] = useState(() => new Set());
  const [bookmarkedIds, setBookmarkedIds] = useState(() => new Set());

  // حالات نموذج الرفع
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState('courses');
  const [uploadSourceType, setUploadSourceType] = useState('file'); // 'file' | 'link'
  const [uploadValue, setUploadValue] = useState(''); // رابط YouTube أو رابط خارجي (Drive / Mega)
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);

  // حالات منتدى المناقشة
  const [commentText, setCommentText] = useState('');

  // مزامنة الملف الشخصي والإعجابات والمفضلة
  useEffect(() => {
    let isMounted = true;
    getActiveProfile()
      .then(async (profile) => {
        if (!isMounted) return;
        setCurrentUser(profile);
        if (profile && isSupabaseConfigured) {
          const [likes, bookmarks] = await Promise.all([
            getUserLikedResourceIds(),
            getUserBookmarkedResourceIds(),
          ]);
          if (isMounted) {
            setLikedIds(likes);
            setBookmarkedIds(bookmarks);
          }
        }
      })
      .catch((error) => {
        console.error('Error loading active profile:', error);
        if (isMounted) setCurrentUser(null);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // جلب تفاصيل المادة والموارد (بما فيها موارد الجذع المشترك) والتعليقات من Supabase
  useEffect(() => {
    let isMounted = true;
    if (!isSupabaseConfigured) return undefined;

    const loadData = async () => {
      try {
        const [subjects, filieres, cloudComments] = await Promise.all([
          getSemesterSubjects(cycleId, specId, semesterId),
          getFilieres(),
          fetchSubjectComments(specId, semesterId, subjectId),
        ]);

        const foundSubject = subjects.find((s) => s.id === subjectId) || getSubjectById(specId, semesterId, subjectId) || null;
        const cloudRes = await getSubjectApprovedResources(
          specId,
          semesterId,
          subjectId,
          foundSubject?.sharedGroup || null
        );

        if (isMounted) {
          const labelsMap = {};
          (filieres || []).forEach((f) => {
            if (!labelsMap[f.id]) {
              labelsMap[f.id] = f.name.split('(')[0].trim();
            }
          });
          setFiliereLabels(labelsMap);
          setSubject(foundSubject);
          setApprovedUploads(cloudRes);
          setComments(cloudComments);
        }
      } catch (err) {
        console.error('Error fetching subject data:', err);
      } finally {
        if (isMounted) {
          setLoadingSubject(false);
          setLoadingResources(false);
        }
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [cycleId, specId, semesterId, subjectId]);

  if (!semester) return <Navigate to="/" replace />;
  if (!validSemesters.some((item) => item.id === semesterId)) {
    return <Navigate to={`/specializations/${specId}?cycle=${cycleId}`} replace />;
  }
  if (loadingSubject && !subject) {
    return <p className="text-center py-10 text-slate-500">Chargement du module...</p>;
  }
  if (!subject) return <Navigate to={`/specializations/${specId}/semesters/${semesterId}?cycle=${cycleId}`} replace />;

  const detailPath = (category, resourceId) => (
    `/specializations/${specId}/semesters/${semesterId}/subjects/${subjectId}/resources/${category}/${resourceId}?cycle=${cycleId}`
  );

  const getCombinedResources = (category) => {
    const list = approvedUploads.filter((resource) => resource.category === category);
    if (sortBy === 'popular') {
      return [...list].sort(
        (a, b) => (b.likesCount || 0) - (a.likesCount || 0) || (b.viewsCount || 0) - (a.viewsCount || 0)
      );
    }
    return list;
  };

  const handleOpenPreview = (res) => {
    setPreviewResource(res);
    if (res?.id && !viewedIdsRef.current.has(res.id)) {
      viewedIdsRef.current.add(res.id);
      recordResourceView(res.id);
      setApprovedUploads((prev) =>
        prev.map((item) => (item.id === res.id ? { ...item, viewsCount: (item.viewsCount || 0) + 1 } : item))
      );
    }
  };

  const handleToggleLike = async (resourceId) => {
    if (!currentUser) {
      if (window.confirm('Connectez-vous pour marquer cette ressource comme utile. Aller à la page de connexion ?')) {
        navigate('/auth');
      }
      return;
    }

    const wasLiked = likedIds.has(resourceId);
    const delta = wasLiked ? -1 : 1;

    setLikedIds((prev) => {
      const next = new Set(prev);
      if (wasLiked) next.delete(resourceId);
      else next.add(resourceId);
      return next;
    });
    setApprovedUploads((prev) =>
      prev.map((item) =>
        item.id === resourceId ? { ...item, likesCount: Math.max(0, (item.likesCount || 0) + delta) } : item
      )
    );
    setPreviewResource((prev) =>
      prev && prev.id === resourceId ? { ...prev, likesCount: Math.max(0, (prev.likesCount || 0) + delta) } : prev
    );

    try {
      await toggleResourceLike(resourceId, wasLiked);
    } catch (err) {
      // Revert optimistic update on failure
      setLikedIds((prev) => {
        const next = new Set(prev);
        if (wasLiked) next.add(resourceId);
        else next.delete(resourceId);
        return next;
      });
      setApprovedUploads((prev) =>
        prev.map((item) =>
          item.id === resourceId ? { ...item, likesCount: Math.max(0, (item.likesCount || 0) - delta) } : item
        )
      );
      alert(err.message || 'Impossible de mettre à jour votre vote.');
    }
  };

  const handleToggleBookmark = async (resourceId) => {
    if (!currentUser) {
      if (window.confirm('Connectez-vous pour enregistrer cette ressource dans vos favoris. Aller à la page de connexion ?')) {
        navigate('/auth');
      }
      return;
    }

    const wasBookmarked = bookmarkedIds.has(resourceId);
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (wasBookmarked) next.delete(resourceId);
      else next.add(resourceId);
      return next;
    });

    try {
      await toggleResourceBookmark(resourceId, wasBookmarked);
    } catch (err) {
      setBookmarkedIds((prev) => {
        const next = new Set(prev);
        if (wasBookmarked) next.add(resourceId);
        else next.delete(resourceId);
        return next;
      });
      alert(err.message || 'Impossible de mettre à jour vos favoris.');
    }
  };

  const emptyResourcesMessage = loadingResources
    ? 'Chargement des ressources...'
    : 'Aucune ressource disponible pour le moment.';

  const isExternalDocMode = uploadCategory !== 'youtube' && uploadSourceType === 'link';

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setUploadSuccess('');
    setUploadError('');

    if (!uploadTitle.trim()) {
      setUploadError('Veuillez saisir un titre pour le document.');
      return;
    }
    if (uploadCategory === 'youtube' && !uploadValue.trim()) {
      setUploadError('Veuillez saisir le lien de la vidéo YouTube.');
      return;
    }
    if (isExternalDocMode) {
      if (!uploadValue.trim() || !/^https?:\/\//i.test(uploadValue.trim())) {
        setUploadError('Veuillez saisir un lien valide commençant par https:// (Google Drive, Mega, etc.).');
        return;
      }
    } else if (uploadCategory !== 'youtube') {
      if (!uploadFile) {
        setUploadError('Veuillez sélectionner un fichier à téléverser.');
        return;
      }
      if (uploadFile.size > 50 * 1024 * 1024) {
        setUploadError('La taille du fichier dépasse 50 Mo. Utilisez l’option « Lien externe » (Google Drive).');
        return;
      }
    }

    try {
      setUploading(true);

      if (isSupabaseConfigured) {
        await uploadToSupabase({
          title: uploadTitle.trim(),
          category: uploadCategory,
          specId,
          semesterId,
          subjectId,
          file: isExternalDocMode ? null : uploadFile,
          youtubeUrl: uploadCategory === 'youtube' ? uploadValue.trim() : null,
          externalUrl: isExternalDocMode ? uploadValue.trim() : null,
          authorName: currentUser?.username || 'Étudiant',
        });

        if (isStaffRole(currentUser?.role)) {
          const fresh = await getSubjectApprovedResources(specId, semesterId, subjectId, subject?.sharedGroup || null);
          setApprovedUploads(fresh);
          setUploadSuccess('Ressource ajoutée et publiée directement dans ce module.');
        } else {
          setUploadSuccess('Ressource envoyée avec succès ! Elle apparaîtra après validation par un modérateur.');
        }
      } else {
        let fileUrl = isExternalDocMode || uploadCategory === 'youtube' ? uploadValue.trim() : null;
        let fileSize = isExternalDocMode ? 'Lien externe' : '';
        if (uploadCategory !== 'youtube' && !isExternalDocMode && uploadFile) {
          fileUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (ev) => resolve(ev.target.result);
            reader.onerror = () => reject(new Error('Impossible de lire le fichier.'));
            reader.readAsDataURL(uploadFile);
          });
          const kb = uploadFile.size / 1024;
          fileSize = kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb.toFixed(0)} KB`;
        }

        const newRes = addUploadedResource(
          uploadTitle,
          uploadCategory,
          specId,
          semesterId,
          subjectId,
          currentUser?.username || 'Étudiant',
          uploadCategory === 'youtube' ? uploadValue.trim() : fileSize,
          fileUrl,
          isExternalDocMode ? null : (uploadFile?.name || null)
        );

        if (currentUser?.role !== 'student') {
          approveResource(newRes.id);
          setApprovedUploads(getApprovedResources(subjectId));
          setUploadSuccess('Document ajouté et approuvé automatiquement.');
        } else {
          setUploadSuccess('Document envoyé ! Il apparaîtra après validation par un modérateur.');
        }
      }

      setUploadTitle('');
      setUploadValue('');
      setUploadFile(null);
      const fileInput = document.getElementById('upload-file');
      if (fileInput) fileInput.value = '';
    } catch (err) {
      setUploadError(err.message || 'Une erreur est survenue lors du téléversement.');
    } finally {
      setUploading(false);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    try {
      if (isSupabaseConfigured) {
        const newC = await postSubjectComment(specId, semesterId, subjectId, commentText);
        setComments((prev) => [...prev, newC]);
      } else {
        const newComment = addSubjectComment(subjectId, currentUser?.username || 'Étudiant', commentText);
        setComments((prev) => [...prev, newComment]);
      }
      setCommentText('');
    } catch (err) {
      alert(err.message || 'Erreur lors de l’envoi du commentaire.');
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Supprimer ce commentaire ?')) return;
    try {
      if (isSupabaseConfigured) {
        await deleteSubjectComment(commentId);
      }
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      alert(err.message || 'Erreur lors de la suppression du commentaire.');
    }
  };

  const combinedCourses = getCombinedResources('courses');
  const combinedTds = getCombinedResources('td');
  const combinedExams = getCombinedResources('exams');
  const combinedVideos = getCombinedResources('youtube');

  const filterTabs = [
    { id: 'all', label: 'Tout', count: approvedUploads.length },
    { id: 'courses', label: 'Cours', count: combinedCourses.length },
    { id: 'td', label: 'TD', count: combinedTds.length },
    { id: 'exams', label: 'Examens', count: combinedExams.length },
    { id: 'youtube', label: 'Vidéos', count: combinedVideos.length },
  ];

  const showSection = (id) => activeTab === 'all' || activeTab === id;
  const cycleTheme = getCycleTheme(cycleId);
  const getSourceBadge = (resource) => {
    if (!resource?.specId || resource.specId === specId) return null;
    const label = filiereLabels[resource.specId] || resource.specId.toUpperCase();
    return `Via ${label}`;
  };
  const activeTabEmpty =
    !loadingResources &&
    ((activeTab === 'all' && approvedUploads.length === 0) ||
      (activeTab === 'courses' && combinedCourses.length === 0) ||
      (activeTab === 'td' && combinedTds.length === 0) ||
      (activeTab === 'exams' && combinedExams.length === 0) ||
      (activeTab === 'youtube' && combinedVideos.length === 0));

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Module Header Banner */}
      <section className={`relative overflow-hidden rounded-2xl border border-slate-200 dark:border-zinc-700/80 bg-gradient-to-br ${cycleTheme.bannerBg} p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4`}>
        <div className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${cycleTheme.accentBar}`} />

        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${cycleTheme.badge}`}>
              {semester.id}
            </span>
            {subject.sharedGroup && (
              <span
                title="Les ressources de ce module sont partagées avec les autres filières du tronc commun"
                className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60"
              >
                Tronc commun partagé
              </span>
            )}
            <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
              {approvedUploads.length} ressource{approvedUploads.length > 1 ? 's' : ''} validée{approvedUploads.length > 1 ? 's' : ''}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1.5">
            {subject.name}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1">
            Cliquez sur une carte pour ouvrir l&apos;aperçu instantané ou télécharger.
          </p>
        </div>

        {loadingResources && (
          <span className="text-xs text-blue-600 dark:text-blue-400 font-semibold animate-pulse">
            Synchronisation cloud...
          </span>
        )}
      </section>

      {/* تبويبات التصفية السريعة + الترتيب (الأحدث / الأكثر استحساناً) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {filterTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const dotColor = tab.id !== 'all' ? getCategoryTheme(tab.id).dot : null;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                  isActive
                    ? 'bg-blue-900 dark:bg-blue-600 text-white shadow-xs'
                    : 'bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:border-blue-900 dark:hover:border-blue-500'
                }`}
              >
                {dotColor && !isActive && <span className={`w-2 h-2 rounded-full ${dotColor}`} />}
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 dark:bg-zinc-700 text-slate-500 dark:text-zinc-400'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <label htmlFor="sort-resources" className="text-xs text-slate-400 dark:text-zinc-500 font-medium">
            Trier :
          </label>
          <select
            id="sort-resources"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-900 dark:focus:ring-blue-600"
          >
            <option value="recent">Plus récents</option>
            <option value="popular">Les plus appréciés</option>
          </select>
        </div>
      </div>

      {loadingResources ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-40 rounded-2xl bg-slate-200/70 dark:bg-zinc-800" />
          ))}
        </div>
      ) : activeTabEmpty ? (
        <div className="text-center py-10 px-4 bg-white dark:bg-zinc-800/80 border border-dashed border-slate-200 dark:border-zinc-700 rounded-2xl space-y-3">
          <EmptyStateIllustration variant="resources" />
          <p className="text-sm font-semibold text-slate-700 dark:text-zinc-200">
            {activeTab === 'all'
              ? 'Aucune ressource partagée dans ce module pour le moment.'
              : 'Aucune ressource dans cette catégorie pour le moment.'}
          </p>
          <p className="text-xs text-slate-400 dark:text-zinc-500 max-w-md mx-auto">
            Vous avez un cours, un TD ou un examen corrigé ? Partagez-le ci-dessous pour aider votre promo.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {showSection('courses') && (activeTab === 'courses' || combinedCourses.length > 0) && (
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${getCategoryTheme('courses').badge}`}>
                  <CategoryIcon category="courses" className="w-3.5 h-3.5" />
                </span>
                <h3 className={`text-sm font-bold uppercase tracking-wider ${getCategoryTheme('courses').sectionText}`}>
                  Cours Magistraux
                </h3>
                <span className="text-xs text-slate-400 dark:text-zinc-500 font-semibold">({combinedCourses.length})</span>
              </div>
              {combinedCourses.length === 0 ? (
                <p className="text-sm text-slate-400 dark:text-zinc-500 italic">{emptyResourcesMessage}</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {combinedCourses.map((resource) => (
                    <ResourceCard
                      key={resource.id}
                      {...resource}
                      type="Cours"
                      detailPath={detailPath('courses', resource.id)}
                      isLiked={likedIds.has(resource.id)}
                      isBookmarked={bookmarkedIds.has(resource.id)}
                      sourceBadge={getSourceBadge(resource)}
                      onPreview={handleOpenPreview}
                      onToggleLike={handleToggleLike}
                      onToggleBookmark={handleToggleBookmark}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {showSection('td') && (activeTab === 'td' || combinedTds.length > 0) && (
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${getCategoryTheme('td').badge}`}>
                  <CategoryIcon category="td" className="w-3.5 h-3.5" />
                </span>
                <h3 className={`text-sm font-bold uppercase tracking-wider ${getCategoryTheme('td').sectionText}`}>
                  Travaux Dirigés (TD)
                </h3>
                <span className="text-xs text-slate-400 dark:text-zinc-500 font-semibold">({combinedTds.length})</span>
              </div>
              {combinedTds.length === 0 ? (
                <p className="text-sm text-slate-400 dark:text-zinc-500 italic">{emptyResourcesMessage}</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {combinedTds.map((resource) => (
                    <ResourceCard
                      key={resource.id}
                      {...resource}
                      type="TD"
                      detailPath={detailPath('td', resource.id)}
                      isLiked={likedIds.has(resource.id)}
                      isBookmarked={bookmarkedIds.has(resource.id)}
                      sourceBadge={getSourceBadge(resource)}
                      onPreview={handleOpenPreview}
                      onToggleLike={handleToggleLike}
                      onToggleBookmark={handleToggleBookmark}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {showSection('exams') && (activeTab === 'exams' || combinedExams.length > 0) && (
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${getCategoryTheme('exams').badge}`}>
                  <CategoryIcon category="exams" className="w-3.5 h-3.5" />
                </span>
                <h3 className={`text-sm font-bold uppercase tracking-wider ${getCategoryTheme('exams').sectionText}`}>
                  Archives Examens &amp; Contrôles
                </h3>
                <span className="text-xs text-slate-400 dark:text-zinc-500 font-semibold">({combinedExams.length})</span>
              </div>
              {combinedExams.length === 0 ? (
                <p className="text-sm text-slate-400 dark:text-zinc-500 italic">{emptyResourcesMessage}</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {combinedExams.map((resource) => (
                    <ResourceCard
                      key={resource.id}
                      {...resource}
                      type="Examen"
                      detailPath={detailPath('exams', resource.id)}
                      isLiked={likedIds.has(resource.id)}
                      isBookmarked={bookmarkedIds.has(resource.id)}
                      sourceBadge={getSourceBadge(resource)}
                      onPreview={handleOpenPreview}
                      onToggleLike={handleToggleLike}
                      onToggleBookmark={handleToggleBookmark}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {showSection('youtube') && (activeTab === 'youtube' || combinedVideos.length > 0) && (
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${getCategoryTheme('youtube').badge}`}>
                  <CategoryIcon category="youtube" className="w-3.5 h-3.5" />
                </span>
                <h3 className={`text-sm font-bold uppercase tracking-wider ${getCategoryTheme('youtube').sectionText}`}>
                  Vidéos &amp; Playlists Recommandées
                </h3>
                <span className="text-xs text-slate-400 dark:text-zinc-500 font-semibold">({combinedVideos.length})</span>
              </div>
              {combinedVideos.length === 0 ? (
                <p className="text-sm text-slate-400 dark:text-zinc-500 italic">{emptyResourcesMessage}</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {combinedVideos.map((video) => {
                    const isVidLiked = likedIds.has(video.id);
                    const isVidSaved = bookmarkedIds.has(video.id);
                    const ytId = extractYouTubeVideoId(video.fileUrl || video.size);
                    const thumbnailUrl = ytId ? `https://img.youtube.com/vi/${ytId}/mqdefault.jpg` : null;
                    return (
                      <div
                        key={video.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleOpenPreview({ ...video, category: 'youtube' })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleOpenPreview({ ...video, category: 'youtube' });
                          }
                        }}
                        className="p-3.5 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 hover:border-red-500/60 dark:hover:border-red-500/70 rounded-2xl flex space-x-3.5 hover:shadow-md hover:-translate-y-0.5 cursor-pointer transition-all group text-left"
                      >
                        <div className="w-32 sm:w-36 h-20 bg-slate-900 rounded-xl flex-shrink-0 flex items-center justify-center relative overflow-hidden">
                          {thumbnailUrl && (
                            <img
                              src={thumbnailUrl}
                              alt={video.title}
                              loading="lazy"
                              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          )}
                          <div className="absolute inset-0 bg-black/25 group-hover:bg-black/15 transition" />
                          <div className="w-9 h-9 rounded-full bg-red-600/95 flex items-center justify-center text-white shadow-md z-10 group-hover:scale-110 transition-transform">
                            <svg className="w-4 h-4 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                          </div>
                        </div>
                        <div className="flex flex-col justify-between py-0.5 min-w-0 flex-1">
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                              {getSourceBadge(video) && (
                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60">
                                  {getSourceBadge(video)}
                                </span>
                              )}
                            </div>
                            <h4 className="font-bold text-sm text-slate-800 dark:text-zinc-100 line-clamp-2 group-hover:text-red-700 dark:group-hover:text-red-400 transition">
                              {video.title}
                            </h4>
                            <p className="text-xs text-slate-400 dark:text-zinc-500 mt-0.5">{video.channel || video.author || 'YouTube'}</p>
                          </div>
                          <div className="flex items-center justify-between pt-2 text-[11px] text-slate-400 dark:text-zinc-500">
                            <div className="flex items-center gap-2.5">
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleToggleLike(video.id); }}
                                className={`inline-flex items-center gap-1 font-semibold px-1.5 py-0.5 rounded transition cursor-pointer ${
                                  isVidLiked ? 'text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50' : 'hover:text-blue-700 dark:hover:text-blue-400'
                                }`}
                              >
                                👍 {video.likesCount || 0}
                              </button>
                              <span>👁 {video.viewsCount || 0}</span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleToggleBookmark(video.id); }}
                              title={isVidSaved ? 'Retirer des favoris' : 'Sauvegarder'}
                              className={`p-1 rounded transition cursor-pointer ${isVidSaved ? 'text-amber-500' : 'hover:text-amber-500'}`}
                            >
                              <svg className="w-3.5 h-3.5" fill={isVidSaved ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      <hr className="border-slate-200 dark:border-zinc-800" />

      {/* قسم رفع الملفات والمنتدى */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <div className="bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-lg text-slate-900 dark:text-white">Partager un document</h3>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 font-semibold">
              Max 50 Mo ou Lien
            </span>
          </div>
          <p className="text-xs text-slate-400 dark:text-zinc-500">
            Aidez vos camarades en partageant vos cours, TDs ou examens corrigés.
          </p>

          {currentUser ? (
            <form onSubmit={handleUploadSubmit} className="space-y-4 pt-2">
              {uploadSuccess && (
                <div className="p-3 text-xs bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900 rounded-xl">
                  {uploadSuccess}
                </div>
              )}
              {uploadError && (
                <div className="p-3 text-xs bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900 rounded-xl">
                  {uploadError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="upload-title" className="block text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase mb-1">
                    Titre du document
                  </label>
                  <input
                    id="upload-title"
                    type="text"
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    placeholder="Ex: TD1 Algorithmique corrigé"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-900"
                  />
                </div>

                <div>
                  <label htmlFor="upload-category" className="block text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase mb-1">
                    Catégorie
                  </label>
                  <select
                    id="upload-category"
                    value={uploadCategory}
                    onChange={(e) => setUploadCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-900"
                  >
                    <option value="courses">Cours</option>
                    <option value="td">Travaux Dirigés (TD)</option>
                    <option value="exams">Examen / Contrôle</option>
                    <option value="youtube">Vidéo YouTube</option>
                  </select>
                </div>
              </div>

              {uploadCategory !== 'youtube' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setUploadSourceType('file');
                      setUploadValue('');
                    }}
                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      uploadSourceType === 'file'
                        ? 'bg-blue-900 dark:bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-700'
                    }`}
                  >
                    Fichier (≤ 50 Mo)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setUploadSourceType('link');
                      setUploadFile(null);
                    }}
                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      uploadSourceType === 'link'
                        ? 'bg-blue-900 dark:bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-700'
                    }`}
                  >
                    Lien externe (Drive / Mega)
                  </button>
                </div>
              )}

              {uploadCategory === 'youtube' ? (
                <div>
                  <label htmlFor="upload-value" className="block text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase mb-1">
                    Lien de la vidéo (YouTube)
                  </label>
                  <input
                    id="upload-value"
                    type="url"
                    value={uploadValue}
                    onChange={(e) => setUploadValue(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-900"
                  />
                </div>
              ) : isExternalDocMode ? (
                <div>
                  <label htmlFor="upload-external-url" className="block text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase mb-1">
                    Lien du document (Google Drive, OneDrive, Mega...)
                  </label>
                  <input
                    id="upload-external-url"
                    type="url"
                    value={uploadValue}
                    onChange={(e) => setUploadValue(e.target.value)}
                    placeholder="https://drive.google.com/file/d/..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-900"
                  />
                </div>
              ) : (
                <div>
                  <label htmlFor="upload-file" className="block text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase mb-1">
                    Fichier (PDF, Word, PowerPoint ou image — max 50 Mo)
                  </label>
                  <div className="relative">
                    <input
                      id="upload-file"
                      type="file"
                      accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg"
                      onChange={(e) => setUploadFile(e.target.files[0] || null)}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                    <div className="w-full px-3 py-2 bg-slate-50 dark:bg-zinc-900 border-2 border-dashed border-slate-300 dark:border-zinc-600 rounded-xl text-xs text-slate-500 dark:text-zinc-400 flex items-center gap-2 hover:border-blue-500 transition">
                      <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/>
                      </svg>
                      {uploadFile ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold truncate">{uploadFile.name} — {(uploadFile.size/1024).toFixed(0)} KB</span>
                      ) : (
                        <span>Cliquez pour sélectionner un fichier...</span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={uploading}
                className="w-full px-4 py-2 bg-blue-900 dark:bg-blue-600 hover:bg-blue-800 dark:hover:bg-blue-500 text-white font-semibold text-xs rounded-xl transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {uploading ? (
                  <>
                    <svg className="animate-spin w-3 h-3" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                    </svg>
                    Vérification &amp; envoi...
                  </>
                ) : isExternalDocMode || uploadCategory === 'youtube' ? 'Partager le lien' : 'Téléverser le document'}
              </button>
            </form>
          ) : (
            <div className="p-4 bg-slate-50 dark:bg-zinc-900/50 border border-slate-100 dark:border-zinc-800 rounded-xl text-center">
              <p className="text-xs text-slate-500 dark:text-zinc-400 mb-3">
                Vous devez être connecté pour partager des ressources.
              </p>
              <Link
                to="/auth"
                className="inline-flex px-4 py-2 bg-blue-900 dark:bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-800 transition"
              >
                Se connecter
              </Link>
            </div>
          )}
        </div>

        {/* منتدى المناقشات */}
        <div className="bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 rounded-2xl p-6 shadow-sm space-y-4">
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">Forum de discussion</h3>
          <p className="text-xs text-slate-400 dark:text-zinc-500">
            Posez vos questions ou discutez des notions du cours avec vos camarades.
          </p>

          <div className="space-y-4 max-h-64 overflow-y-auto pr-1">
            {comments.length === 0 ? (
              <p className="text-xs text-slate-400 dark:text-zinc-500 italic text-center py-6">
                Aucun message pour le moment. Soyez le premier à lancer le débat !
              </p>
            ) : (
              comments.map((comment) => {
                const canDelete = isStaffRole(currentUser?.role) || (currentUser?.id && comment.userId === currentUser.id);
                return (
                  <div key={comment.id} className="p-3 bg-slate-50 dark:bg-zinc-900/40 rounded-xl border border-slate-100 dark:border-zinc-800/80 text-left space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-blue-900 dark:text-blue-400 flex items-center gap-1">
                        <span className="w-4 h-4 rounded-full bg-blue-100 dark:bg-blue-950 flex items-center justify-center text-[8px] font-bold text-blue-900 dark:text-blue-300">
                          {(comment.username || 'U').substring(0, 2).toUpperCase()}
                        </span>
                        {comment.username}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400 dark:text-zinc-500">{comment.date}</span>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(comment.id)}
                            title="Supprimer ce commentaire"
                            className="text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition cursor-pointer"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-zinc-300 whitespace-pre-wrap">
                      {comment.text}
                    </p>
                  </div>
                );
              })
            )}
          </div>

          {currentUser ? (
            <form onSubmit={handleCommentSubmit} className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Écrivez votre message ici..."
                className="flex-1 px-3 py-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-900"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-blue-900 dark:bg-blue-600 hover:bg-blue-800 dark:hover:bg-blue-500 text-white font-semibold text-xs rounded-xl transition cursor-pointer"
              >
                Envoyer
              </button>
            </form>
          ) : (
            <div className="p-3 bg-slate-50 dark:bg-zinc-900/50 border border-slate-100 dark:border-zinc-800 rounded-xl text-center text-xs text-slate-400 dark:text-zinc-500">
              Connectez-vous pour participer à la discussion.
            </div>
          )}
        </div>
      </section>

      <ResourcePreviewModal
        resource={previewResource}
        onClose={() => setPreviewResource(null)}
        isLiked={previewResource ? likedIds.has(previewResource.id) : false}
        isBookmarked={previewResource ? bookmarkedIds.has(previewResource.id) : false}
        onToggleLike={handleToggleLike}
        onToggleBookmark={handleToggleBookmark}
      />
    </div>
  );
}
