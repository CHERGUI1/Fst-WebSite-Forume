import { supabase, isSupabaseConfigured } from './supabase';
import { extractGoogleDriveFileId, extractYouTubeVideoId } from './previewUtils';
import {
  getFilieres as getLocalFilieres,
  saveLocalFiliere,
  deleteLocalFiliere,
  getSubjectsData,
  getSubjectsForSemester,
  addSubject as addLocalSubject,
  updateSubjectName as updateLocalSubjectName,
  deleteSubject as deleteLocalSubject,
} from '../data/mockData';

const CURRENT_USER_KEY = 'unishare_current_user';
const CACHE_TTL_MS = 60_000; // 1 minute in-memory cache for fast mobile navigation

let filieresCache = { data: null, timestamp: 0 };

const invalidateFilieresCache = () => {
  filieresCache = { data: null, timestamp: 0 };
};

const mapFiliere = (row) => ({
  id: row.id,
  cycleId: row.cycle_id,
  name: row.name,
  description: row.description || '',
  modulesCount: row.modules_count || 0,
});

const mapSubject = (row) => ({
  id: row.id,
  name: row.name,
  cycleId: row.cycle_id,
  specId: row.specialization_id,
  semesterId: row.semester_id,
  sharedGroup: row.shared_group || null,
});

// 0. FILIÈRES (with lightweight in-memory cache)
export async function getFilieres(cycleId = null, { forceRefresh = false } = {}) {
  if (!isSupabaseConfigured) {
    return getLocalFilieres(cycleId);
  }

  const now = Date.now();
  if (!forceRefresh && filieresCache.data && now - filieresCache.timestamp < CACHE_TTL_MS) {
    return cycleId
      ? filieresCache.data.filter((item) => item.cycleId === cycleId)
      : filieresCache.data;
  }

  const { data, error } = await supabase.from('filieres').select('*').order('name');
  if (error) throw error;

  const mapped = (data || []).map(mapFiliere);
  filieresCache = { data: mapped, timestamp: now };

  return cycleId ? mapped.filter((item) => item.cycleId === cycleId) : mapped;
}

export async function saveFiliere(filiere, original = null) {
  if (!isSupabaseConfigured) return saveLocalFiliere(filiere, original);
  const row = {
    id: filiere.id,
    cycle_id: filiere.cycleId,
    name: filiere.name,
    description: filiere.description,
    modules_count: filiere.modulesCount || 0,
  };
  const { error } = original
    ? await supabase.from('filieres').update(row).eq('id', original.id).eq('cycle_id', original.cycleId)
    : await supabase.from('filieres').insert(row);
  if (error) throw error;
  invalidateFilieresCache();
}

export async function removeFiliere(id, cycleId) {
  if (!isSupabaseConfigured) return deleteLocalFiliere(id, cycleId);
  const { error } = await supabase.from('filieres').delete().eq('id', id).eq('cycle_id', cycleId);
  if (error) throw error;
  invalidateFilieresCache();
}

// 0b. SUBJECTS / MODULES
export async function getAllSubjects() {
  if (!isSupabaseConfigured) {
    const localFilieres = getLocalFilieres();
    const cycleBySpec = new Map(localFilieres.map((f) => [f.id, f.cycleId]));
    const subjects = [];
    Object.entries(getSubjectsData()).forEach(([specId, semesters]) => {
      Object.entries(semesters || {}).forEach(([semesterId, list]) => {
        (list || []).forEach((subject) => {
          subjects.push({
            id: subject.id,
            name: subject.name,
            cycleId: cycleBySpec.get(specId) || (['S5', 'S6'].includes(semesterId) ? 'licence' : 'deust'),
            specId,
            semesterId,
          });
        });
      });
    });
    return subjects;
  }

  const { data, error } = await supabase
    .from('subjects')
    .select('*')
    .order('name');

  if (error) throw error;
  return (data || []).map(mapSubject);
}

export async function getSemesterSubjects(cycleId, specId, semesterId) {
  if (!isSupabaseConfigured) {
    return getSubjectsForSemester(specId, semesterId).map((subject) => ({
      id: subject.id,
      name: subject.name,
      cycleId,
      specId,
      semesterId,
    }));
  }

  const { data, error } = await supabase
    .from('subjects')
    .select('*')
    .eq('cycle_id', cycleId)
    .eq('specialization_id', specId)
    .eq('semester_id', semesterId)
    .order('name');

  if (error) throw error;
  return (data || []).map(mapSubject);
}

export async function createSubject(cycleId, specId, semesterId, id, name) {
  if (!isSupabaseConfigured) {
    addLocalSubject(specId, semesterId, id, name);
    return { id, name, cycleId, specId, semesterId };
  }

  const { data, error } = await supabase
    .from('subjects')
    .insert({
      cycle_id: cycleId,
      specialization_id: specId,
      semester_id: semesterId,
      id,
      name,
    })
    .select()
    .single();

  if (error) throw error;
  return mapSubject(data);
}

export async function renameSubject(cycleId, specId, semesterId, subjectId, newName) {
  if (!isSupabaseConfigured) {
    updateLocalSubjectName(specId, semesterId, subjectId, newName);
    return;
  }

  const { error } = await supabase
    .from('subjects')
    .update({ name: newName })
    .eq('cycle_id', cycleId)
    .eq('specialization_id', specId)
    .eq('semester_id', semesterId)
    .eq('id', subjectId);

  if (error) throw error;
}

export async function removeSubject(cycleId, specId, semesterId, subjectId) {
  if (!isSupabaseConfigured) {
    deleteLocalSubject(specId, semesterId, subjectId);
    return;
  }

  const { error } = await supabase
    .from('subjects')
    .delete()
    .eq('cycle_id', cycleId)
    .eq('specialization_id', specId)
    .eq('semester_id', semesterId)
    .eq('id', subjectId);

  if (error) throw error;
}

export async function updateSubjectSharedGroup(cycleId, specId, semesterId, subjectId, sharedGroup) {
  if (!isSupabaseConfigured) return null;
  const normalized = (sharedGroup || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/(^-|-$)/g, '') || null;

  const { error } = await supabase
    .from('subjects')
    .update({ shared_group: normalized })
    .eq('cycle_id', cycleId)
    .eq('specialization_id', specId)
    .eq('semester_id', semesterId)
    .eq('id', subjectId);

  if (error) throw error;
  return normalized;
}

export async function getSharedGroupMembers(sharedGroup) {
  if (!isSupabaseConfigured || !sharedGroup) return [];

  const { data, error } = await supabase
    .from('subjects')
    .select('cycle_id, specialization_id, semester_id, id')
    .eq('shared_group', sharedGroup);

  if (error) {
    console.error('Error fetching shared group members:', error);
    return [];
  }
  return data || [];
}

// Compute SHA-256 hex digest in the browser using native Web Crypto API
export async function computeFileSha256(file) {
  if (!file || typeof window === 'undefined' || !window.crypto?.subtle) {
    return null;
  }
  const buffer = await file.arrayBuffer();
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Canonicalize YouTube & Google Drive URLs so minor query variations still match duplicates
export function normalizeExternalUrl(rawUrl, category = null) {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return null;

  const ytId = extractYouTubeVideoId(trimmed);
  if (category === 'youtube' && ytId) {
    return `https://www.youtube.com/watch?v=${ytId}`;
  }

  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    return `https://drive.google.com/file/d/${driveId}/view`;
  }

  return trimmed.replace(/\/+$/, '');
}

// Privacy-safe duplicate check (checks approved AND pending resources via SECURITY DEFINER RPC)
export async function checkDuplicateResource({ fileHash = null, externalUrl = null }) {
  if (!isSupabaseConfigured || (!fileHash && !externalUrl)) return null;

  const { data, error } = await supabase.rpc('check_duplicate_resource', {
    p_file_hash: fileHash || null,
    p_external_url: externalUrl || null,
  });

  if (error) {
    console.warn('Duplicate check RPC warning:', error);
    return null;
  }

  return Array.isArray(data) && data.length > 0 ? data[0] : null;
}

function formatDuplicateMessage(dup) {
  const kindLabel = dup.match_type === 'file_hash' ? 'fichier' : 'lien';
  if (dup.status === 'pending') {
    return `Ce ${kindLabel} a déjà été proposé par un autre étudiant et est en cours de validation.`;
  }
  const location = [dup.specialization_id?.toUpperCase(), dup.semester_id].filter(Boolean).join(' ');
  return `Ce ${kindLabel} existe déjà sur UniShare (« ${dup.title} »${location ? ` — ${location}` : ''}).`;
}

// Helper to sanitize username into email format for Supabase Auth
export const formatEmail = (usernameOrEmail) => {
  const clean = usernameOrEmail.trim().toLowerCase();
  if (clean.includes('@')) return clean;
  const usernamePart = clean.replace(/[^a-z0-9._-]/g, '');
  return `${usernamePart}@unishare.app`;
};

// 1. AUTHENTICATION
export async function signUpUser(username, password, specialization, level, customEmail = null) {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');

  const email = customEmail ? customEmail.trim().toLowerCase() : formatEmail(username);

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/auth`,
      data: {
        username: username.trim(),
        specialization,
        level,
      },
    },
  });

  if (error) throw error;

  const profile = {
    id: data.user?.id,
    username: username.trim(),
    specialization,
    level,
    role: 'student',
  };

  if (data.session) {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(profile));
  } else {
    localStorage.removeItem(CURRENT_USER_KEY);
  }

  return {
    user: data.user,
    profile,
    requiresEmailConfirmation: !data.session,
  };
}

export async function resendSignupConfirmation(email) {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');

  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim().toLowerCase(),
    options: { emailRedirectTo: `${window.location.origin}/auth` },
  });

  if (error) throw error;
}

export async function requestPasswordReset(email) {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');

  const { error } = await supabase.auth.resetPasswordForEmail(
    email.trim().toLowerCase(),
    { redirectTo: `${window.location.origin}/auth?mode=recovery` }
  );

  if (error) throw error;
}

export async function updatePassword(password) {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');

  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

export async function signInUser(email, password) {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');

  const cleanEmail = email.trim().toLowerCase();

  if (!cleanEmail.includes('@')) {
    throw new Error('Veuillez entrer votre adresse e-mail pour vous connecter.');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });

  if (error) throw error;

  const { data: profileData } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .single();

  const profile = profileData || {
    id: data.user.id,
    username: data.user.user_metadata?.username || cleanEmail.split('@')[0],
    specialization: data.user.user_metadata?.specialization || 'ginfo',
    level: data.user.user_metadata?.level || 'S1',
    role: 'student',
  };

  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(profile));
  notifyAuthChanged();
  return { user: data.user, profile };
}

export async function signOutUser() {
  if (isSupabaseConfigured) {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn('Sign out error:', e);
    }
  }
  localStorage.removeItem(CURRENT_USER_KEY);
  notifyAuthChanged();
}

export async function getActiveProfile() {
  if (!isSupabaseConfigured) {
    const raw = localStorage.getItem(CURRENT_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    localStorage.removeItem(CURRENT_USER_KEY);
    return null;
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (profile) {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(profile));
    return profile;
  }

  const fallback = {
    id: user.id,
    username: user.user_metadata?.username || user.email?.split('@')[0],
    specialization: user.user_metadata?.specialization || 'ginfo',
    level: user.user_metadata?.level || 'S1',
    role: 'student',
  };
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(fallback));
  return fallback;
}

export const PENDING_CHANGED_EVENT = 'unishare:pending-changed';
export const AUTH_CHANGED_EVENT = 'unishare:auth-changed';

export const notifyPendingCountChanged = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PENDING_CHANGED_EVENT));
  }
};

export const notifyAuthChanged = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AUTH_CHANGED_EVENT));
  }
};

export const isStaffRole = (role) => role === 'admin' || role === 'moderator';

export async function updateMyAcademicProfile(specialization, level) {
  if (!isSupabaseConfigured) {
    const raw = localStorage.getItem(CURRENT_USER_KEY);
    if (!raw) return null;
    const updated = { ...JSON.parse(raw), specialization, level };
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(updated));
    return updated;
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Veuillez vous connecter.');

  const { data, error } = await supabase
    .from('profiles')
    .update({ specialization, level })
    .eq('id', user.id)
    .select('*')
    .single();

  if (error) throw error;
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(data));
  notifyAuthChanged();
  return data;
}

// 2. RESOURCES & UPLOADS (with batched createSignedUrls for mobile performance)
function formatResourceRow(res, signedUrl = null, youtubeSizeMode = 'url') {
  const isExternalDoc = res.category !== 'youtube' && !res.file_path && Boolean(res.external_url);
  const fileUrl = res.file_path ? signedUrl : res.external_url;

  const kb = (res.file_size || 0) / 1024;
  const sizeStr = kb > 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb.toFixed(0)} KB`;

  let displaySize = sizeStr;
  if (res.category === 'youtube') {
    displaySize = youtubeSizeMode === 'label' ? 'Vidéo' : res.external_url;
  } else if (isExternalDoc) {
    displaySize = 'Lien externe';
  }

  let format = 'PDF';
  if (res.category === 'youtube') {
    format = 'Vidéo';
  } else if (isExternalDoc) {
    format = 'Lien';
  } else if (res.file_name) {
    format = res.file_name.split('.').pop()?.toUpperCase() || 'PDF';
  }

  return {
    id: res.id,
    title: res.title,
    category: res.category,
    specId: res.specialization_id,
    semesterId: res.semester_id,
    subjectId: res.subject_id,
    author: res.author_name,
    size: displaySize,
    fileSizeBytes: res.file_size || 0,
    fileName: res.file_name,
    fileUrl,
    filePath: res.file_path,
    isExternalLink: isExternalDoc || res.category === 'youtube',
    format,
    date: res.created_at ? res.created_at.split('T')[0] : '',
    status: res.status,
    rejectionReason: res.rejection_reason,
    likesCount: res.likes_count || 0,
    viewsCount: res.views_count || 0,
  };
}

async function attachBatchSignedUrls(rows, youtubeSizeMode = 'url') {
  if (!rows || rows.length === 0) return [];

  const filePaths = [...new Set(rows.map((r) => r.file_path).filter(Boolean))];
  const urlByPath = new Map();

  if (filePaths.length > 0) {
    const { data: signedList, error: signError } = await supabase.storage
      .from('unishare-resources')
      .createSignedUrls(filePaths, 86400); // 1 single HTTP request for all files!

    if (signError) {
      console.warn('Batch signed URL warning:', signError);
    } else if (Array.isArray(signedList)) {
      signedList.forEach((entry) => {
        if (entry?.path && entry?.signedUrl) {
          urlByPath.set(entry.path, entry.signedUrl);
        }
      });
    }
  }

  return rows.map((res) =>
    formatResourceRow(res, res.file_path ? (urlByPath.get(res.file_path) || null) : null, youtubeSizeMode)
  );
}

export async function uploadResource({
  title,
  category,
  specId,
  semesterId,
  subjectId,
  file = null,
  youtubeUrl = null,
  externalUrl = null,
  authorName = 'Étudiant',
}) {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Veuillez vous connecter pour téléverser un fichier.');

  let filePath = null;
  let fileName = null;
  let fileSize = null;
  let fileHash = null;
  const rawExternalUrl = category === 'youtube'
    ? (youtubeUrl || externalUrl || '').trim() || null
    : (externalUrl || '').trim() || null;
  const finalExternalUrl = rawExternalUrl ? normalizeExternalUrl(rawExternalUrl, category) : null;

  if (category === 'youtube') {
    if (!finalExternalUrl) throw new Error('Veuillez saisir le lien de la vidéo.');
  } else if (finalExternalUrl) {
    if (!/^https?:\/\//i.test(finalExternalUrl)) {
      throw new Error('Le lien externe doit commencer par https:// ou http://');
    }
  } else {
    if (!file) throw new Error('Veuillez sélectionner un fichier ou fournir un lien externe.');
    fileHash = await computeFileSha256(file);
  }

  // Pre-upload duplicate check (blocks duplicate files BEFORE uploading bytes to Supabase Storage)
  const existingDuplicate = await checkDuplicateResource({
    fileHash,
    externalUrl: finalExternalUrl,
  });
  if (existingDuplicate) {
    throw new Error(formatDuplicateMessage(existingDuplicate));
  }

  if (!finalExternalUrl && file) {
    fileName = file.name;
    fileSize = file.size;
    const fileExt = fileName.split('.').pop();
    const safeName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
    filePath = `${user.id}/${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from('unishare-resources')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) throw new Error(`Erreur de téléversement: ${uploadError.message}`);
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, username')
    .eq('id', user.id)
    .single();

  const isStaff = isStaffRole(profile?.role);
  const finalAuthor = profile?.username || authorName;

  const { data: inserted, error: insertError } = await supabase
    .from('resources')
    .insert({
      title,
      category,
      specialization_id: specId,
      semester_id: semesterId,
      subject_id: subjectId,
      uploader_id: user.id,
      author_name: finalAuthor,
      file_path: filePath,
      file_name: fileName,
      file_size: fileSize,
      file_hash: fileHash,
      external_url: finalExternalUrl,
      status: isStaff ? 'approved' : 'pending',
    })
    .select()
    .single();

  if (insertError) {
    if (filePath) {
      try {
        await supabase.storage.from('unishare-resources').remove([filePath]);
      } catch (cleanupError) {
        console.warn('Orphaned storage cleanup warning:', cleanupError);
      }
    }
    if (insertError.code === '23505') {
      throw new Error('Ce fichier ou ce lien existe déjà sur UniShare.');
    }
    throw new Error(`Erreur d'enregistrement: ${insertError.message}`);
  }

  notifyPendingCountChanged();
  return inserted;
}

// Fetch approved resources scoped to (specId, semesterId, subjectId) + any shared Tronc-Commun sibling modules
export async function getSubjectApprovedResources(specId, semesterId, subjectId, sharedGroup = null) {
  if (!isSupabaseConfigured) return [];

  let query = supabase
    .from('resources')
    .select('*')
    .eq('status', 'approved')
    .order('created_at', { ascending: false });

  if (sharedGroup) {
    const members = await getSharedGroupMembers(sharedGroup);
    const pairs = [
      { specialization_id: specId, semester_id: semesterId, id: subjectId },
      ...members,
    ];
    const uniqueConditions = new Set(
      pairs
        .filter((m) => m.specialization_id && m.semester_id && m.id)
        .map((m) => `and(specialization_id.eq.${m.specialization_id},semester_id.eq.${m.semester_id},subject_id.eq.${m.id})`)
    );
    query = query.or([...uniqueConditions].join(','));
  } else {
    query = query.eq('subject_id', subjectId);
    if (specId) query = query.eq('specialization_id', specId);
    if (semesterId) query = query.eq('semester_id', semesterId);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching approved resources:', error);
    return [];
  }

  return attachBatchSignedUrls(data, 'url');
}

// Fetch single resource details by ID (for ResourceDetail page)
export async function getResourceById(resourceId) {
  if (!isSupabaseConfigured) return null;

  const { data, error } = await supabase
    .from('resources')
    .select('*')
    .eq('id', resourceId)
    .maybeSingle();

  if (error || !data) {
    if (error) console.error('Error fetching resource detail:', error);
    return null;
  }

  const [formatted] = await attachBatchSignedUrls([data], 'label');
  return formatted || null;
}

export async function getSearchableApprovedResources() {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('resources')
    .select('id, title, category, specialization_id, semester_id, subject_id, author_name, file_size, external_url, likes_count, views_count, created_at')
    .eq('status', 'approved')
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data || []).map((resource) => ({
    id: resource.id,
    title: resource.title,
    category: resource.category,
    specId: resource.specialization_id,
    semesterId: resource.semester_id,
    subjectId: resource.subject_id,
    author: resource.author_name,
    likesCount: resource.likes_count || 0,
    viewsCount: resource.views_count || 0,
    size: resource.file_size
      ? `${(resource.file_size / (1024 * 1024)).toFixed(1)} MB`
      : resource.external_url && resource.category !== 'youtube'
        ? 'Lien externe'
        : '',
    channel: resource.category === 'youtube' ? 'YouTube' : null,
    date: resource.created_at ? resource.created_at.split('T')[0] : '',
  }));
}

// Fetch latest approved resources with ready-to-preview URLs (for Home "Derniers ajouts" feed)
export async function getRecentApprovedResources(limit = 6) {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('resources')
    .select('*')
    .eq('status', 'approved')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Error fetching recent resources:', error);
    return [];
  }

  return attachBatchSignedUrls(data || [], 'url');
}

// Lightweight map of approved resource counts per subject in a given semester (including shared Tronc-Commun groups)
export async function getSemesterResourceCounts(specId, semesterId, subjectsList = null) {
  if (!isSupabaseConfigured) return {};

  const counts = {};
  const sharedGroups = [...new Set((subjectsList || []).map((s) => s.sharedGroup).filter(Boolean))];

  if (sharedGroups.length === 0) {
    const { data, error } = await supabase
      .from('resources')
      .select('subject_id')
      .eq('status', 'approved')
      .eq('specialization_id', specId)
      .eq('semester_id', semesterId);

    if (error) {
      console.error('Error fetching semester resource counts:', error);
      return {};
    }

    (data || []).forEach((row) => {
      if (row.subject_id) {
        counts[row.subject_id] = (counts[row.subject_id] || 0) + 1;
      }
    });
    return counts;
  }

  // Include resources uploaded in sibling Tronc-Commun modules
  const { data: siblingRows, error: sibError } = await supabase
    .from('subjects')
    .select('specialization_id, semester_id, id, shared_group')
    .in('shared_group', sharedGroups);

  if (sibError) {
    console.error('Error fetching shared group siblings:', sibError);
  }

  const groupByKey = new Map();
  const conditionSet = new Set([`and(specialization_id.eq.${specId},semester_id.eq.${semesterId})`]);

  (siblingRows || []).forEach((row) => {
    const key = `${row.specialization_id}:${row.semester_id}:${row.id}`;
    groupByKey.set(key, row.shared_group);
    conditionSet.add(`and(specialization_id.eq.${row.specialization_id},semester_id.eq.${row.semester_id},subject_id.eq.${row.id})`);
  });

  const { data, error } = await supabase
    .from('resources')
    .select('specialization_id, semester_id, subject_id')
    .eq('status', 'approved')
    .or([...conditionSet].join(','));

  if (error) {
    console.error('Error fetching semester resource counts:', error);
    return {};
  }

  const localByGroup = new Map();
  (subjectsList || []).forEach((sub) => {
    if (sub.sharedGroup) {
      const arr = localByGroup.get(sub.sharedGroup) || [];
      arr.push(sub.id);
      localByGroup.set(sub.sharedGroup, arr);
    }
  });

  (data || []).forEach((row) => {
    const rowKey = `${row.specialization_id}:${row.semester_id}:${row.subject_id}`;
    const matchedGroup = groupByKey.get(rowKey);
    if (matchedGroup && localByGroup.has(matchedGroup)) {
      localByGroup.get(matchedGroup).forEach((localSubId) => {
        counts[localSubId] = (counts[localSubId] || 0) + 1;
      });
    } else if (row.specialization_id === specId && row.semester_id === semesterId && row.subject_id) {
      counts[row.subject_id] = (counts[row.subject_id] || 0) + 1;
    }
  });

  return counts;
}

// Fetch all resources for admin moderation (batched signed URLs)
export async function getAdminUploads() {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('resources')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching admin uploads:', error);
    return [];
  }

  return attachBatchSignedUrls(data, 'label');
}

// Update resource metadata (edit title, category, filière, semester, module before/after approval)
export async function updateResourceDetails(resourceId, { title, category, specId, semesterId, subjectId }) {
  if (!isSupabaseConfigured) return;

  const updates = {
    title: title.trim(),
    category,
    specialization_id: specId,
    semester_id: semesterId,
    subject_id: subjectId,
  };

  const { error } = await supabase
    .from('resources')
    .update(updates)
    .eq('id', resourceId);

  if (error) throw error;
}

// Lightweight pending count for navbar badge
export async function getPendingUploadsCount() {
  if (!isSupabaseConfigured) return 0;

  const { count, error } = await supabase
    .from('resources')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'pending');

  if (error) return 0;
  return count || 0;
}

// Approve resource
export async function approveUpload(resourceId) {
  if (!isSupabaseConfigured) return;

  const { data: { user } } = await supabase.auth.getUser();

  const { error } = await supabase
    .from('resources')
    .update({
      status: 'approved',
      reviewed_at: new Date().toISOString(),
      reviewed_by: user?.id || null,
    })
    .eq('id', resourceId);

  if (error) throw error;
  notifyPendingCountChanged();
}

// Reject resource
export async function rejectUpload(resourceId, reason = '') {
  if (!isSupabaseConfigured) return;

  const { data: { user } } = await supabase.auth.getUser();

  const { error } = await supabase
    .from('resources')
    .update({
      status: 'rejected',
      rejection_reason: reason,
      reviewed_at: new Date().toISOString(),
      reviewed_by: user?.id || null,
    })
    .eq('id', resourceId);

  if (error) throw error;
  notifyPendingCountChanged();
}

// Delete resource (removes file from bucket + row from DB)
export async function deleteUpload(resourceId, filePath = null) {
  if (!isSupabaseConfigured) return;

  if (filePath) {
    try {
      await supabase.storage.from('unishare-resources').remove([filePath]);
    } catch (e) {
      console.warn('Storage delete warning:', e);
    }
  }

  const { error } = await supabase
    .from('resources')
    .delete()
    .eq('id', resourceId);

  if (error) throw error;
  notifyPendingCountChanged();
}

// 3. USER MANAGEMENT (Admin)
export async function getAllProfiles() {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching profiles:', error);
    return [];
  }

  return (data || []).map((p) => ({
    id: p.id,
    username: p.username,
    specialization: p.specialization,
    level: p.level,
    role: p.role,
    createdAt: p.created_at,
  }));
}

export async function updateProfileRole(userId, newRole) {
  if (!isSupabaseConfigured) return;

  const { error } = await supabase
    .from('profiles')
    .update({ role: newRole })
    .eq('id', userId);

  if (error) throw error;
}

// 4. USER CONTRIBUTIONS (Profile page)
export async function getUserContributions(userId) {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('resources')
    .select('*')
    .eq('uploader_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching user contributions:', error);
    return [];
  }

  return (data || []).map((res) => ({
    id: res.id,
    title: res.title,
    category: res.category,
    specId: res.specialization_id,
    semesterId: res.semester_id,
    subjectId: res.subject_id,
    author: res.author_name,
    status: res.status,
    rejectionReason: res.rejection_reason,
    likesCount: res.likes_count || 0,
    viewsCount: res.views_count || 0,
    date: res.created_at ? res.created_at.split('T')[0] : '',
  }));
}

// 4b. LIKES ("Utile"), BOOKMARKS ("Mes favoris") & VIEWS
export async function getUserLikedResourceIds() {
  if (!isSupabaseConfigured) return new Set();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Set();

  const { data, error } = await supabase
    .from('resource_likes')
    .select('resource_id')
    .eq('user_id', user.id);

  if (error) return new Set();
  return new Set((data || []).map((row) => row.resource_id));
}

export async function toggleResourceLike(resourceId, currentlyLiked) {
  if (!isSupabaseConfigured) throw new Error('Connectez-vous pour aimer une ressource.');
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Veuillez vous connecter pour marquer une ressource comme utile.');

  if (currentlyLiked) {
    const { error } = await supabase
      .from('resource_likes')
      .delete()
      .eq('resource_id', resourceId)
      .eq('user_id', user.id);
    if (error) throw error;
    return false;
  }

  const { error } = await supabase
    .from('resource_likes')
    .insert({ resource_id: resourceId, user_id: user.id });
  if (error) throw error;
  return true;
}

export async function getUserBookmarkedResourceIds() {
  if (!isSupabaseConfigured) return new Set();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Set();

  const { data, error } = await supabase
    .from('resource_bookmarks')
    .select('resource_id')
    .eq('user_id', user.id);

  if (error) return new Set();
  return new Set((data || []).map((row) => row.resource_id));
}

export async function toggleResourceBookmark(resourceId, currentlyBookmarked) {
  if (!isSupabaseConfigured) throw new Error('Connectez-vous pour enregistrer un favori.');
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Veuillez vous connecter pour enregistrer cette ressource dans vos favoris.');

  if (currentlyBookmarked) {
    const { error } = await supabase
      .from('resource_bookmarks')
      .delete()
      .eq('resource_id', resourceId)
      .eq('user_id', user.id);
    if (error) throw error;
    return false;
  }

  const { error } = await supabase
    .from('resource_bookmarks')
    .insert({ resource_id: resourceId, user_id: user.id });
  if (error) throw error;
  return true;
}

export async function getUserBookmarks() {
  if (!isSupabaseConfigured) return [];
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: rows, error } = await supabase
    .from('resource_bookmarks')
    .select('created_at, resources(*)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching bookmarks:', error);
    return [];
  }

  const validResources = (rows || [])
    .map((row) => row.resources)
    .filter((res) => res && res.status === 'approved');

  return attachBatchSignedUrls(validResources, 'url');
}

export async function recordResourceView(resourceId) {
  if (!isSupabaseConfigured || !resourceId) return;
  try {
    await supabase.rpc('increment_resource_views', { target_resource_id: resourceId });
  } catch {
    // Non-critical telemetry; ignore network errors silently
  }
}

export async function getPendingUploads() {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('resources')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching pending uploads:', error);
    return [];
  }

  return (data || []).map((res) => ({
    id: res.id,
    title: res.title,
    category: res.category,
    specId: res.specialization_id,
    semesterId: res.semester_id,
    subjectId: res.subject_id,
    author: res.author_name,
    status: res.status,
    date: res.created_at ? res.created_at.split('T')[0] : '',
  }));
}

// 5. COMMENTS (scoped by specialization_id, semester_id, subject_id)
export async function fetchSubjectComments(specId, semesterId, subjectId) {
  if (!isSupabaseConfigured) return [];

  let query = supabase
    .from('comments')
    .select('*')
    .eq('subject_id', subjectId)
    .order('created_at', { ascending: true });

  if (specId && semesterId) {
    query = query.or(
      `and(specialization_id.eq.${specId},semester_id.eq.${semesterId}),specialization_id.is.null`
    );
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching comments:', error);
    return [];
  }

  return (data || []).map((c) => ({
    id: c.id,
    userId: c.user_id,
    specId: c.specialization_id,
    semesterId: c.semester_id,
    subjectId: c.subject_id,
    username: c.username,
    text: c.body,
    date: new Date(c.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }),
  }));
}

export async function postSubjectComment(specId, semesterId, subjectId, text) {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured.');

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Veuillez vous connecter pour commenter.');

  const { data: profile } = await supabase
    .from('profiles')
    .select('username')
    .eq('id', user.id)
    .single();

  const username = profile?.username || user.email?.split('@')[0] || 'Étudiant';

  const { data, error } = await supabase
    .from('comments')
    .insert({
      specialization_id: specId,
      semester_id: semesterId,
      subject_id: subjectId,
      user_id: user.id,
      username,
      body: text.trim(),
    })
    .select()
    .single();

  if (error) throw error;

  return {
    id: data.id,
    userId: data.user_id,
    specId: data.specialization_id,
    semesterId: data.semester_id,
    subjectId: data.subject_id,
    username: data.username,
    text: data.body,
    date: new Date(data.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }),
  };
}

export async function deleteSubjectComment(commentId) {
  if (!isSupabaseConfigured) return;

  const { error } = await supabase
    .from('comments')
    .delete()
    .eq('id', commentId);

  if (error) throw error;
}
