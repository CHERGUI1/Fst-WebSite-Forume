import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { getResourcePreviewInfo } from '../lib/previewUtils';

export default function ResourcePreviewModal({
  resource,
  onClose,
  isLiked = false,
  isBookmarked = false,
  onToggleLike,
  onToggleBookmark,
}) {
  const [frameLoaded, setFrameLoaded] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    setFrameLoaded(false);
    setReloadNonce(0);
  }, [resource]);

  useEffect(() => {
    if (!resource) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [resource, onClose]);

  if (!resource) return null;

  const preview = getResourcePreviewInfo(resource);

  return createPortal(
    <div
      className="fixed inset-0 z-50 h-dvh w-screen flex items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={resource.title}
    >
      <div
        className="w-full h-full sm:h-[90dvh] sm:max-w-5xl bg-white dark:bg-zinc-900 sm:rounded-2xl border border-slate-200 dark:border-zinc-700 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <header className="flex items-center justify-between gap-2 sm:gap-3 px-4 py-3 border-b border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex-shrink-0">
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white truncate">
              {resource.title}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
              {resource.author || 'UniShare'}
              {resource.date ? ` • ${resource.date}` : ''}
              {resource.size && resource.category !== 'youtube' ? ` • ${resource.size}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            {onToggleLike && resource?.id && (
              <button
                type="button"
                onClick={() => onToggleLike(resource.id)}
                title={isLiked ? 'Retirer le vote utile' : 'Marquer comme utile'}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition inline-flex items-center gap-1 cursor-pointer ${
                  isLiked
                    ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                    : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-700'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill={isLiked ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                </svg>
                <span>{resource.likesCount || 0}</span>
              </button>
            )}

            {onToggleBookmark && resource?.id && (
              <button
                type="button"
                onClick={() => onToggleBookmark(resource.id)}
                title={isBookmarked ? 'Retirer des favoris' : 'Enregistrer dans mes favoris'}
                className={`p-2 rounded-lg transition cursor-pointer ${
                  isBookmarked
                    ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-500'
                    : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-700'
                }`}
              >
                <svg className="w-4 h-4" fill={isBookmarked ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
              </button>
            )}

            {preview.usesExternalViewer && (
              <button
                type="button"
                onClick={() => {
                  setFrameLoaded(false);
                  setReloadNonce((n) => n + 1);
                }}
                title="Recharger l’aperçu"
                className="p-2 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-700 transition cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>
            )}

            {preview.downloadUrl && (
              <a
                href={preview.downloadUrl}
                target="_blank"
                rel="noreferrer"
                download={resource.fileName || resource.title}
                title="Télécharger"
                aria-label="Télécharger"
                className="p-2 sm:px-3 sm:py-1.5 rounded-lg bg-blue-900 dark:bg-blue-600 hover:bg-blue-800 dark:hover:bg-blue-500 text-white text-xs font-semibold transition inline-flex items-center gap-1.5 shadow-xs"
              >
                <svg className="w-4 h-4 sm:w-3.5 sm:h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                <span className="hidden sm:inline">Télécharger</span>
              </a>
            )}

            {preview.openUrl && (
              <a
                href={preview.openUrl}
                target="_blank"
                rel="noreferrer"
                title="Ouvrir dans un nouvel onglet"
                className="p-2 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-700 transition"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer l’aperçu"
              className="p-2 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 transition cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </header>

        {/* Preview body */}
        <div className="relative flex-1 bg-slate-100 dark:bg-zinc-950 overflow-auto flex items-center justify-center">
          {preview.kind === 'iframe' && preview.embedUrl ? (
            <>
              {!frameLoaded && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs text-slate-500 dark:text-zinc-400 pointer-events-none">
                  <svg className="animate-spin w-5 h-5 text-blue-900 dark:text-blue-500" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  <span>Chargement de l’aperçu...</span>
                </div>
              )}
              <iframe
                key={`${preview.embedUrl}-${reloadNonce}`}
                src={preview.embedUrl}
                title={resource.title}
                onLoad={() => setFrameLoaded(true)}
                className="w-full h-full border-0 bg-white relative z-10"
                allow="autoplay; fullscreen"
              />
            </>
          ) : preview.kind === 'youtube' && preview.embedUrl ? (
            <div className="w-full max-w-4xl aspect-video p-2 sm:p-6">
              <iframe
                src={preview.embedUrl}
                title={resource.title}
                className="w-full h-full rounded-xl border-0 shadow-lg"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : preview.kind === 'image' && preview.embedUrl ? (
            <img
              src={preview.embedUrl}
              alt={resource.title}
              className="max-w-full max-h-full object-contain p-4"
            />
          ) : (
            <div className="text-center max-w-md p-8 space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-blue-400 flex items-center justify-center mx-auto font-bold text-lg">
                {resource.format || 'DOC'}
              </div>
              <p className="text-sm text-slate-600 dark:text-zinc-300">
                L’aperçu intégré n’est pas disponible pour ce format. Vous pouvez l’ouvrir ou le télécharger directement.
              </p>
              <div className="flex justify-center gap-3">
                {preview.downloadUrl && (
                  <a
                    href={preview.downloadUrl}
                    target="_blank"
                    rel="noreferrer"
                    download={resource.fileName || resource.title}
                    className="px-4 py-2 rounded-xl bg-blue-900 dark:bg-blue-600 text-white text-sm font-semibold hover:bg-blue-800 transition"
                  >
                    Télécharger
                  </a>
                )}
                {preview.openUrl && (
                  <a
                    href={preview.openUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 text-sm font-semibold hover:bg-slate-300 dark:hover:bg-zinc-700 transition"
                  >
                    Ouvrir le lien
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
