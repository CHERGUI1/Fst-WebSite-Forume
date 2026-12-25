import { Link } from 'react-router-dom';
import { getResourcePreviewInfo } from '../lib/previewUtils';
import { CategoryIcon, getCategoryTheme } from './UiGraphics';

export default function ResourceCard({
  id,
  title,
  date,
  size,
  type,
  hasCorrection,
  detailPath,
  fileUrl,
  fileName,
  isExternalLink,
  format,
  category,
  author,
  likesCount = 0,
  viewsCount = 0,
  isLiked = false,
  isBookmarked = false,
  sourceBadge = null,
  onPreview,
  onToggleLike,
  onToggleBookmark,
}) {
  const previewInfo = getResourcePreviewInfo({ fileUrl, fileName, isExternalLink, format, category, size });
  const directDownloadUrl = previewInfo.downloadUrl;
  const fallbackOpenUrl = previewInfo.openUrl;
  const catTheme = getCategoryTheme(category || type);

  const fullResource = {
    id,
    title,
    date,
    size,
    type,
    fileUrl,
    fileName,
    isExternalLink,
    format,
    category,
    author,
    likesCount,
    viewsCount,
  };

  const handleCardClick = () => {
    if (onPreview) onPreview(fullResource);
  };

  return (
    <div
      onClick={handleCardClick}
      role={onPreview ? 'button' : undefined}
      tabIndex={onPreview ? 0 : undefined}
      onKeyDown={(e) => {
        if (onPreview && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          handleCardClick();
        }
      }}
      className={`relative overflow-hidden p-4 bg-white dark:bg-zinc-800 rounded-2xl border border-slate-200 dark:border-zinc-700/80 ${catTheme.hoverBorder} hover:shadow-md hover:-translate-y-0.5 transition-all group flex flex-col justify-between min-h-[158px] cursor-pointer text-left`}
    >
      {/* Subtle category top accent */}
      <div className={`absolute top-0 inset-x-0 h-1 ${catTheme.topBar} opacity-85`} />

      <div className="pt-0.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md uppercase ${catTheme.badge}`}>
              <CategoryIcon category={category || type} className="w-3 h-3" />
              {type}
            </span>
            {hasCorrection && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                + Corrigé
              </span>
            )}
            {sourceBadge && (
              <span
                title="Ressource partagée depuis une filière du tronc commun"
                className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60"
              >
                {sourceBadge}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-zinc-700/80 text-slate-500 dark:text-zinc-300 font-semibold uppercase">
              {format || 'PDF'}
            </span>
            {onToggleBookmark && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleBookmark(id);
                }}
                title={isBookmarked ? 'Retirer des favoris' : 'Enregistrer dans mes favoris'}
                className={`p-1 rounded-md transition cursor-pointer ${
                  isBookmarked
                    ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40'
                    : 'text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-zinc-700'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill={isBookmarked ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
              </button>
            )}
          </div>
        </div>

        <h4 className="font-bold text-sm text-slate-800 dark:text-zinc-100 mt-2.5 line-clamp-2 group-hover:text-blue-900 dark:group-hover:text-blue-400 transition leading-snug">
          {title}
        </h4>
        <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1.5 truncate">
          {date}{size ? ` • ${size}` : ''}
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 text-xs text-slate-400 dark:text-zinc-500 pt-2.5 mt-3 border-t border-slate-100 dark:border-zinc-700/50">
        {/* Likes + Views */}
        <div className="flex items-center gap-2.5">
          {onToggleLike ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleLike(id);
              }}
              title={isLiked ? 'Retirer le vote utile' : 'Marquer comme utile'}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md font-semibold transition cursor-pointer ${
                isLiked
                  ? 'text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-zinc-700'
              }`}
            >
              <svg className="w-3.5 h-3.5" fill={isLiked ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
              </svg>
              <span>{likesCount}</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1">
              <span>👍 {likesCount}</span>
            </span>
          )}

          <span className="inline-flex items-center gap-1 text-[11px]" title="Vues">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            <span>{viewsCount}</span>
          </span>
        </div>

        {/* Direct action */}
        {directDownloadUrl ? (
          <a
            href={directDownloadUrl}
            target="_blank"
            rel="noreferrer"
            download={fileName || title}
            className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline flex items-center gap-1 flex-shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
            </svg>
            Télécharger
          </a>
        ) : fallbackOpenUrl ? (
          <a
            href={fallbackOpenUrl}
            target="_blank"
            rel="noreferrer"
            className="text-blue-900 dark:text-blue-400 font-semibold hover:underline flex items-center gap-1 flex-shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            Ouvrir
          </a>
        ) : (
          <Link
            to={detailPath}
            onClick={(e) => e.stopPropagation()}
            className="text-blue-900 dark:text-blue-400 font-semibold hover:underline flex items-center gap-1 flex-shrink-0"
          >
            Détails
          </Link>
        )}
      </div>
    </div>
  );
}
