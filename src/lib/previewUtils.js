// Helpers to resolve instant in-app previews and direct download links
// for Google Drive, YouTube, and Supabase Storage resources.

export function isMobileDevice() {
  if (typeof navigator === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

export function extractGoogleDriveFileId(url) {
  if (!url || typeof url !== 'string') return null;
  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i,
    /drive\.google\.com\/open\?[^#]*id=([a-zA-Z0-9_-]+)/i,
    /drive\.google\.com\/uc\?[^#]*id=([a-zA-Z0-9_-]+)/i,
    /docs\.google\.com\/(?:document|presentation|spreadsheets)\/d\/([a-zA-Z0-9_-]+)/i,
  ];
  for (const regex of patterns) {
    const match = url.match(regex);
    if (match?.[1]) return match[1];
  }
  return null;
}

export function extractYouTubeVideoId(url) {
  if (!url || typeof url !== 'string') return null;
  const patterns = [
    /(?:youtube\.com\/watch\?[^#]*v=)([a-zA-Z0-9_-]{11})/i,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/i,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/i,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/i,
  ];
  for (const regex of patterns) {
    const match = url.match(regex);
    if (match?.[1]) return match[1];
  }
  return null;
}

export function getResourcePreviewInfo(resource) {
  const url = resource?.fileUrl || (resource?.category === 'youtube' ? resource?.size : null);
  if (!url) {
    return { kind: 'none', embedUrl: null, downloadUrl: null, openUrl: null };
  }

  // 1. YouTube video
  const ytId = extractYouTubeVideoId(url);
  if (resource?.category === 'youtube' || ytId) {
    return {
      kind: ytId ? 'youtube' : 'external',
      embedUrl: ytId ? `https://www.youtube.com/embed/${ytId}` : null,
      downloadUrl: null,
      openUrl: url,
    };
  }

  // 2. Google Drive document/file (native Google HTML preview — works on BOTH mobile & desktop!)
  const driveId = extractGoogleDriveFileId(url);
  if (driveId) {
    return {
      kind: 'iframe',
      embedUrl: `https://drive.google.com/file/d/${driveId}/preview`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${driveId}`,
      openUrl: `https://drive.google.com/file/d/${driveId}/view`,
    };
  }

  // 3. Direct file URL (e.g. Supabase Storage signed URL)
  const lowerFormat = (resource?.format || resource?.fileName?.split('.').pop() || '').toLowerCase();
  if (['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(lowerFormat)) {
    return {
      kind: 'image',
      embedUrl: url,
      downloadUrl: url,
      openUrl: url,
    };
  }

  const isDocOrPdf = ['pdf', 'doc', 'docx', 'ppt', 'pptx'].includes(lowerFormat);
  if (isDocOrPdf) {
    // Desktop browsers natively render PDFs inside <iframe>.
    // Mobile browsers (Android Chrome / WebViews) replace raw PDF iframes with a gray "Open" button,
    // so we route mobile PDFs and Office docs through Google Docs Viewer for instant inline rendering.
    const useGoogleViewer = isMobileDevice() || lowerFormat !== 'pdf';
    return {
      kind: 'iframe',
      embedUrl: useGoogleViewer
        ? `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(url)}`
        : url,
      downloadUrl: url,
      openUrl: url,
      usesExternalViewer: useGoogleViewer,
    };
  }

  // 4. Other external links (OneDrive, Mega, etc.)
  return {
    kind: 'external',
    embedUrl: null,
    downloadUrl: resource?.isExternalLink ? null : url,
    openUrl: url,
  };
}
