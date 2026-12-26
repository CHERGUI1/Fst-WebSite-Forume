import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const GRAPH_API_VERSION = "v22.0";
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB safe limit for Edge Function RAM
const MAX_BATCH_FILES = 6; // Safety cap per multi-file request
const MEDIA_CACHE_DAYS = 25; // Meta retains uploaded media for 30 days

const CATEGORY_LABELS: Record<string, string> = {
  courses: "Cours",
  td: "TD",
  exams: "Examen",
  youtube: "Vidéo",
};

const CATEGORY_ICONS: Record<string, string> = {
  courses: "📘",
  td: "📝",
  exams: "🎯",
  youtube: "🎬",
};

const CATEGORY_ORDER = ["courses", "td", "exams", "youtube"];

const STOP_WORDS = new Set([
  "le", "la", "les", "de", "du", "des", "un", "une", "et", "en", "pour", "sur", "avec",
  "svp", "stp", "please", "merci", "salam", "salut", "bonjour", "bonsoir", "hi", "hello",
  "je", "veux", "cherche", "besoin", "fichier", "document", "pdf", "envoyer", "envoie",
  "ممكن", "تبعث", "ارسل", "أرسل", "ابعت", "بغيت", "عطيني", "اعطيني", "أعطيني", "أريد", "اريد",
  "ملف", "الملف", "الدوكيمون", "دوكيمون", "ديال", "في", "من", "على", "لو", "سمحت", "شكرا", "شكراً",
  "لي", "ليا", "بغينا", "تقدر", "واش", "كاين",
]);

const GREETING_PATTERNS = [
  /^(salam|slm|salut|bonjour|bonsoir|hi|hello|hey|start|menu|help|aide|\?)$/i,
  /^(السلام|السلام عليكم|سلام|اهلا|أهلا|أهلاً|مرحبا|مرحباً|مساعدة|القائمة)$/i,
];

const ALL_KEYWORDS = /^(الكل|كلشي|كلها|الجميع|tous|tout|all)$/i;

function normalizeText(input: string): string {
  return (input || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/([a-z])([0-9])/g, "$1 $2")
    .replace(/([0-9])([a-z])/g, "$1 $2")
    .replace(/[_/\\\-.,:;!?()\[\]{}«»"']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function truncate(str: string, max: number): string {
  if (!str) return "";
  if (str.length <= max) return str;
  return str.slice(0, Math.max(1, max - 1)).trimEnd() + "…";
}

function extractGoogleDriveFileId(url: string | null): string | null {
  if (!url) return null;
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

function inferMimeType(filename: string, contentTypeHeader?: string | null): string {
  const cleanHeader = (contentTypeHeader || "").split(";")[0].trim().toLowerCase();
  if (
    cleanHeader &&
    cleanHeader !== "application/octet-stream" &&
    !cleanHeader.startsWith("text/html")
  ) {
    return cleanHeader;
  }
  const ext = (filename.split(".").pop() || "").toLowerCase();
  const map: Record<string, string> = {
    pdf: "application/pdf",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ppt: "application/vnd.ms-powerpoint",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    xls: "application/vnd.ms-excel",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    txt: "text/plain",
  };
  return map[ext] || "application/pdf";
}

function ensureSafeFilename(resource: any): string {
  if (resource.file_name && /\.[a-z0-9]{2,5}$/i.test(resource.file_name)) {
    return resource.file_name;
  }
  const cleanTitle = (resource.title || "UniShare_Document")
    .replace(/[<>:"/\\|?*]+/g, "")
    .trim()
    .slice(0, 80);
  return `${cleanTitle || "UniShare_Document"}.pdf`;
}

function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "";
  const kb = bytes / 1024;
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} Mo` : `${Math.round(kb)} Ko`;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function verifyMetaSignature(rawBody: string, signatureHeader: string | null, appSecret: string): Promise<boolean> {
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(appSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuffer = await crypto.subtle.sign("HMAC", key, enc.encode(rawBody));
  const computedHex = Array.from(new Uint8Array(sigBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return timingSafeEqual(`sha256=${computedHex}`, signatureHeader.toLowerCase());
}

function getWhatsAppConfig() {
  return {
    accessToken: Deno.env.get("WHATSAPP_ACCESS_TOKEN") || "",
    phoneNumberId: Deno.env.get("WHATSAPP_PHONE_NUMBER_ID") || "",
    verifyToken: Deno.env.get("WHATSAPP_VERIFY_TOKEN") || "",
    appSecret: Deno.env.get("WHATSAPP_APP_SECRET") || "",
  };
}

async function callWhatsAppApi(phoneNumberId: string, accessToken: string, body: Record<string, unknown>) {
  const res = await fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("WhatsApp API error:", res.status, JSON.stringify(json));
  }
  return { ok: res.ok, status: res.status, data: json };
}

async function sendTextMessage(phoneNumberId: string, accessToken: string, to: string, text: string) {
  return callWhatsAppApi(phoneNumberId, accessToken, {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to,
    type: "text",
    text: { preview_url: true, body: text },
  });
}

async function markMessageAsRead(phoneNumberId: string, accessToken: string, messageId: string) {
  await callWhatsAppApi(phoneNumberId, accessToken, {
    messaging_product: "whatsapp",
    status: "read",
    message_id: messageId,
  }).catch(() => {});
}

// Parse multi-number selection like "1", "1 2 3", "1,2,4", "1-4", or "1-3 5"
function parseMultiSelection(input: string, maxLen: number): number[] | null {
  const cleaned = input.trim();
  if (!cleaned || !/^[0-9,\s\-]+$/.test(cleaned)) return null;

  const indices: number[] = [];
  const seen = new Set<number>();
  const parts = cleaned.split(/[\s,]+/).filter(Boolean);

  for (const part of parts) {
    const rangeMatch = part.match(/^(\d+)-(\d+)$/);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      if (start < 1 || end < start || end > maxLen) return null;
      for (let n = start; n <= end; n++) {
        if (!seen.has(n - 1)) {
          seen.add(n - 1);
          indices.push(n - 1);
        }
      }
    } else if (/^\d+$/.test(part)) {
      const num = Number(part);
      if (num < 1 || num > maxLen) return null;
      if (!seen.has(num - 1)) {
        seen.add(num - 1);
        indices.push(num - 1);
      }
    } else {
      return null;
    }
  }

  return indices.length > 0 ? indices : null;
}

function detectCategoryHint(normQuery: string): string | null {
  if (/(^|\s)(exam|examen|examens|cc|controle|rattrapage|ds|امتحان|امتحانات|فرض)(\s|$)/.test(normQuery)) {
    return "exams";
  }
  if (/(^|\s)(td|tds|serie|series|exercice|exercices|سلسلة|تمارين|تي دي)(\s|$)/.test(normQuery)) {
    return "td";
  }
  if (/(^|\s)(cours|cour|resume|chapitre|درس|دروس|ملخص)(\s|$)/.test(normQuery)) {
    return "courses";
  }
  if (/(^|\s)(video|videos|youtube|فيديو|شرح)(\s|$)/.test(normQuery)) {
    return "youtube";
  }
  return null;
}

function detectSemesterHint(normQuery: string): string | null {
  const m = normQuery.match(/\b(s\s*[1-6])\b/i);
  return m ? m[1].replace(/\s+/g, "").toUpperCase() : null;
}

async function searchApprovedResources(supabase: any, rawQuery: string, forcedCategory: string | null = null) {
  const normQuery = normalizeText(rawQuery);
  const detectedCategory = detectCategoryHint(normQuery);
  const categoryFilter = forcedCategory || detectedCategory;
  const semesterHint = detectSemesterHint(normQuery);

  const categoryWords = new Set([
    "cours", "cour", "td", "tds", "serie", "series", "exam", "examen", "examens",
    "cc", "controle", "video", "videos", "youtube",
    "درس", "دروس", "امتحان", "امتحانات", "سلسلة", "تمارين", "فيديو", "فرض",
  ]);

  const tokens = normQuery
    .split(" ")
    .filter((t) => t.length >= 1 && !STOP_WORDS.has(t) && !categoryWords.has(t));

  let queryBuilder = supabase
    .from("resources")
    .select("id, title, category, specialization_id, semester_id, subject_id, file_path, external_url, file_name, file_size, likes_count, views_count, created_at")
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .limit(500);

  if (forcedCategory) {
    queryBuilder = queryBuilder.eq("category", forcedCategory);
  }

  const [{ data: resources, error: resErr }, { data: subjects }] = await Promise.all([
    queryBuilder,
    supabase.from("subjects").select("specialization_id, semester_id, id, name"),
  ]);

  if (resErr || !resources) {
    console.error("Error searching resources:", resErr);
    return { matches: [], detectedCategory, isSpecificQuery: false };
  }

  const subjectNameMap = new Map<string, string>();
  (subjects || []).forEach((s: any) => {
    subjectNameMap.set(`${s.specialization_id}:${s.semester_id}:${s.id}`, s.name);
    if (!subjectNameMap.has(s.id)) subjectNameMap.set(s.id, s.name);
  });

  const effectiveTokens = tokens.length > 0 ? tokens : normQuery.split(" ").filter((t) => t.length >= 2);
  const compactQuery = effectiveTokens.join("");

  const scored = resources
    .map((r: any) => {
      const subjectName =
        subjectNameMap.get(`${r.specialization_id}:${r.semester_id}:${r.subject_id}`) ||
        subjectNameMap.get(r.subject_id) ||
        r.subject_id;

      const normTitle = normalizeText(r.title);
      const normSubject = normalizeText(subjectName);
      const normSpec = normalizeText(r.specialization_id);
      const normSem = normalizeText(r.semester_id);
      const combined = `${normTitle} ${normSubject} ${normSpec} ${normSem}`;
      const compactCombined = combined.replace(/\s+/g, "");

      let score = 0;
      let tokenHits = 0;
      let titleTokenHits = 0;

      if (effectiveTokens.length === 0) {
        if (categoryFilter && r.category === categoryFilter) score += 10;
        if (semesterHint && r.semester_id === semesterHint) score += 6;
      } else {
        for (const tok of effectiveTokens) {
          if (normTitle.includes(tok)) {
            score += 5;
            tokenHits++;
            titleTokenHits++;
          } else if (normSubject.includes(tok)) {
            score += 4;
            tokenHits++;
          } else if (normSpec.includes(tok) || normSem === tok) {
            score += 3;
            tokenHits++;
          }
        }
        if (compactQuery.length >= 4 && compactCombined.includes(compactQuery)) {
          score += 6;
          tokenHits++;
        }
        if (tokenHits === 0) return null;
        if (tokenHits === effectiveTokens.length) score += 5;
      }

      if (categoryFilter) {
        if (r.category === categoryFilter) {
          score += 8;
        } else if (detectedCategory) {
          // Student explicitly asked for TD/Cours/Examen — filter out wrong categories
          return null;
        }
      }
      if (semesterHint && r.semester_id === semesterHint) score += 3;
      score += Math.min(3, (r.likes_count || 0) * 0.25);

      return { ...r, subjectName, _score: score, _titleHits: titleTokenHits };
    })
    .filter(Boolean)
    .sort((a: any, b: any) => b._score - a._score || (b.likes_count || 0) - (a.likes_count || 0));

  // Query is considered specific if user mentioned a category OR a number/specific word matching a title directly
  const hasSpecificTitleNumber = Boolean(detectedCategory && /\b\d+\b/.test(normQuery));
  const isSpecificQuery = Boolean(detectedCategory || forcedCategory || hasSpecificTitleNumber);

  return { matches: scored, detectedCategory, isSpecificQuery };
}

async function fetchResourceBinary(supabase: any, resource: any): Promise<{ bytes: Uint8Array; mimeType: string; filename: string } | null> {
  const filename = ensureSafeFilename(resource);

  if (resource.file_path) {
    const { data, error } = await supabase.storage
      .from("unishare-resources")
      .download(resource.file_path);

    if (error || !data) {
      console.error("Storage download error:", error);
      return null;
    }
    const buf = new Uint8Array(await data.arrayBuffer());
    if (buf.byteLength > MAX_UPLOAD_BYTES) return null;
    return {
      bytes: buf,
      mimeType: inferMimeType(filename, data.type),
      filename,
    };
  }

  if (resource.external_url) {
    const driveId = extractGoogleDriveFileId(resource.external_url);
    const downloadUrl = driveId
      ? `https://drive.google.com/uc?export=download&id=${driveId}&confirm=t`
      : resource.external_url;

    const resp = await fetch(downloadUrl, { redirect: "follow" });
    if (!resp.ok) {
      console.error("External download failed:", resp.status, downloadUrl);
      return null;
    }

    const contentType = resp.headers.get("content-type") || "";
    if (contentType.toLowerCase().includes("text/html")) {
      console.warn("Drive/external link returned HTML instead of binary file:", downloadUrl);
      return null;
    }

    const contentLength = Number(resp.headers.get("content-length") || 0);
    if (contentLength > MAX_UPLOAD_BYTES) {
      console.warn("File exceeds Edge Function upload limit:", contentLength);
      return null;
    }

    const buf = new Uint8Array(await resp.arrayBuffer());
    if (buf.byteLength === 0 || buf.byteLength > MAX_UPLOAD_BYTES) return null;

    return {
      bytes: buf,
      mimeType: inferMimeType(filename, contentType),
      filename,
    };
  }

  return null;
}

async function uploadMediaToWhatsApp(
  phoneNumberId: string,
  accessToken: string,
  bytes: Uint8Array,
  mimeType: string,
  filename: string
): Promise<string | null> {
  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append("type", mimeType);
  form.append("file", new Blob([bytes], { type: mimeType }), filename);

  const res = await fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/media`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: form,
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json?.id) {
    console.error("Meta Media upload error:", res.status, JSON.stringify(json));
    return null;
  }
  return json.id as string;
}

async function deliverResource(
  supabase: any,
  phoneNumberId: string,
  accessToken: string,
  to: string,
  resource: any
) {
  const catLabel = CATEGORY_LABELS[resource.category] || "Document";
  const metaLine = `${catLabel} • ${resource.specialization_id?.toUpperCase() || ""} ${resource.semester_id || ""}`.trim();

  if (resource.category === "youtube") {
    await sendTextMessage(
      phoneNumberId,
      accessToken,
      to,
      `🎬 *${resource.title}*\n${metaLine}\n\n🔗 ${resource.external_url}\n\n_UniShare • unishare.page_`
    );
    await supabase.rpc("increment_resource_views", { target_resource_id: resource.id }).catch(() => {});
    return;
  }

  const nowIso = new Date().toISOString();
  const { data: cached } = await supabase
    .from("whatsapp_media_cache")
    .select("wa_media_id, filename, expires_at")
    .eq("resource_id", resource.id)
    .gt("expires_at", nowIso)
    .maybeSingle();

  let mediaId: string | null = cached?.wa_media_id || null;
  let filename: string = cached?.filename || ensureSafeFilename(resource);

  if (!mediaId) {
    const fetched = await fetchResourceBinary(supabase, resource);
    if (fetched) {
      filename = fetched.filename;
      mediaId = await uploadMediaToWhatsApp(
        phoneNumberId,
        accessToken,
        fetched.bytes,
        fetched.mimeType,
        fetched.filename
      );

      if (mediaId) {
        const expiresAt = new Date(Date.now() + MEDIA_CACHE_DAYS * 24 * 60 * 60 * 1000).toISOString();
        await supabase.from("whatsapp_media_cache").upsert({
          resource_id: resource.id,
          wa_media_id: mediaId,
          filename,
          mime_type: fetched.mimeType,
          expires_at: expiresAt,
        });
      }
    }
  }

  if (mediaId) {
    const sendRes = await callWhatsAppApi(phoneNumberId, accessToken, {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "document",
      document: {
        id: mediaId,
        filename,
        caption: `📄 ${resource.title}\n${metaLine} • UniShare (unishare.page)`,
      },
    });

    if (sendRes.ok) {
      await supabase.rpc("increment_resource_views", { target_resource_id: resource.id }).catch(() => {});
      return;
    }

    await supabase.from("whatsapp_media_cache").delete().eq("resource_id", resource.id);
  }

  const fallbackUrl = resource.external_url || "https://unishare.page";
  await sendTextMessage(
    phoneNumberId,
    accessToken,
    to,
    `📄 *${resource.title}*\n${metaLine}\n\n⚠️ هذا الملف كبير جداً للإرسال المباشر عبر البوت، يمكنك تحميله من الرابط:\n🔗 ${fallbackUrl}\n\n🌐 https://unishare.page`
  );
}

async function deliverBatch(
  supabase: any,
  phoneNumberId: string,
  accessToken: string,
  to: string,
  resources: any[]
) {
  const capped = resources.slice(0, MAX_BATCH_FILES);
  if (capped.length > 1) {
    const extraNote = resources.length > MAX_BATCH_FILES
      ? ` (الحد الأقصى ${MAX_BATCH_FILES} ملفات في كل طلب)`
      : "";
    await sendTextMessage(
      phoneNumberId,
      accessToken,
      to,
      `⏳ جاري إرسال *${capped.length}* ملفات دفعة واحدة${extraNote}...`
    );
  }

  for (const res of capped) {
    await deliverResource(supabase, phoneNumberId, accessToken, to, res);
  }
}

async function saveSession(supabase: any, phone: string, sessionData: Record<string, unknown>) {
  await supabase.from("whatsapp_sessions").upsert({
    phone_number: phone,
    last_results: sessionData,
    updated_at: new Date().toISOString(),
  });
}

async function getSession(supabase: any, phone: string): Promise<{ ids: string[]; query: string }> {
  const { data } = await supabase
    .from("whatsapp_sessions")
    .select("last_results")
    .eq("phone_number", phone)
    .maybeSingle();

  const raw = data?.last_results;
  if (Array.isArray(raw)) {
    return { ids: raw, query: "" };
  }
  if (raw && typeof raw === "object") {
    return {
      ids: Array.isArray(raw.ids) ? raw.ids : [],
      query: typeof raw.query === "string" ? raw.query : "",
    };
  }
  return { ids: [], query: "" };
}

async function sendCategoryPicker(
  supabase: any,
  phoneNumberId: string,
  accessToken: string,
  to: string,
  query: string,
  matches: any[]
) {
  const counts: Record<string, number> = {};
  for (const m of matches) {
    counts[m.category] = (counts[m.category] || 0) + 1;
  }

  const availableCats = CATEGORY_ORDER.filter((cat) => (counts[cat] || 0) > 0);
  await saveSession(supabase, to, { query, ids: matches.slice(0, 10).map((m) => m.id) });

  // Up to 3 categories -> native 1-tap WhatsApp Quick Reply Buttons!
  if (availableCats.length <= 3) {
    const buttons = availableCats.map((cat) => ({
      type: "reply",
      reply: {
        id: `cat:${cat}`,
        title: truncate(`${CATEGORY_ICONS[cat]} ${CATEGORY_LABELS[cat]} (${counts[cat]})`, 20),
      },
    }));

    const res = await callWhatsAppApi(phoneNumberId, accessToken, {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "interactive",
      interactive: {
        type: "button",
        header: { type: "text", text: "📚 UniShare — اختر النوع" },
        body: {
          text: `وجدت *${matches.length}* ملفاً لـ « ${truncate(query, 40)} ».\nماذا تريد بالضبط؟`,
        },
        footer: { text: "أو اكتب اسم الملف مباشرة مثل: td 4" },
        action: { buttons },
      },
    });
    if (res.ok) return;
  }

  // 4 categories (or fallback) -> clean Interactive List of categories
  const rows = [
    ...availableCats.map((cat) => ({
      id: `cat:${cat}`,
      title: truncate(`${CATEGORY_ICONS[cat]} ${CATEGORY_LABELS[cat]}`, 24),
      description: `${counts[cat]} ملفات متوفرة`,
    })),
    {
      id: "cat:all",
      title: "📂 عرض الكل",
      description: `عرض أفضل ${Math.min(10, matches.length)} ملفات من جميع الفئات`,
    },
  ];

  await callWhatsAppApi(phoneNumberId, accessToken, {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to,
    type: "interactive",
    interactive: {
      type: "list",
      header: { type: "text", text: "📚 UniShare — اختر النوع" },
      body: {
        text: `وجدت *${matches.length}* ملفاً لـ « ${truncate(query, 40)} ».\nاختر نوع الملفات التي تريدها:`,
      },
      footer: { text: "UniShare • مجاني على نجمة 6 (*6)" },
      action: {
        button: "اختر النوع 📂",
        sections: [{ title: "الفئات المتوفرة", rows }],
      },
    },
  });
}

async function sendSearchResultsMenu(
  supabase: any,
  phoneNumberId: string,
  accessToken: string,
  to: string,
  label: string,
  matches: any[]
) {
  const topMatches = matches.slice(0, 9); // Reserve 1 slot for "تحميل الكل" if <= 6 files
  await saveSession(supabase, to, { query: label, ids: topMatches.map((m) => m.id) });

  // Single match -> instant PDF delivery with zero extra clicks!
  if (topMatches.length === 1) {
    await deliverResource(supabase, phoneNumberId, accessToken, to, topMatches[0]);
    return;
  }

  const rows = topMatches.map((m, idx) => {
    const cat = CATEGORY_LABELS[m.category] || "Doc";
    const sizeTxt = formatBytes(m.file_size);
    const descParts = [m.title, m.semester_id, sizeTxt].filter(Boolean).join(" • ");
    return {
      id: `res:${m.id}`,
      title: truncate(`${idx + 1}. [${cat}] ${m.title}`, 24),
      description: truncate(descParts, 72),
    };
  });

  // Add 1-tap "Download All" option inside the list when 2..MAX_BATCH_FILES files!
  if (topMatches.length >= 2 && topMatches.length <= MAX_BATCH_FILES) {
    rows.push({
      id: "batch:all",
      title: truncate(`📥 تحميل الكل (${topMatches.length})`, 24),
      description: `إرسال جميع الملفات الـ ${topMatches.length} دفعة واحدة`,
    });
  }

  const interactiveRes = await callWhatsAppApi(phoneNumberId, accessToken, {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to,
    type: "interactive",
    interactive: {
      type: "list",
      header: { type: "text", text: "📚 UniShare — اختر ملفاتك" },
      body: {
        text: `إليك *${topMatches.length}* ملفات لـ « ${truncate(label, 38)} »:\n\n• اضغط على القائمة لاختيار ملف واحد\n• أو أرسل عدة أرقام معاً مثل *1 2 3* (أو *1-4* أو *الكل*) لتحميلها دفعة واحدة!`,
      },
      footer: { text: `حتى ${MAX_BATCH_FILES} ملفات دفعة واحدة • يعمل على *6` },
      action: {
        button: "عرض الملفات 📥",
        sections: [{ title: "الملفات المتوفرة", rows }],
      },
    },
  });

  if (!interactiveRes.ok) {
    const lines = topMatches.map((m, idx) => {
      const cat = CATEGORY_LABELS[m.category] || "Doc";
      const sizeTxt = formatBytes(m.file_size);
      return `${idx + 1}️⃣ *[${cat}]* ${m.title}${sizeTxt ? ` (${sizeTxt})` : ""}`;
    });
    await sendTextMessage(
      phoneNumberId,
      accessToken,
      to,
      `📚 *نتائج « ${label} »:*\n\n${lines.join("\n")}\n\nأرسل رقماً واحداً، أو عدة أرقام مثل *1 2 3* أو كلمة *الكل* 👇`
    );
  }
}

async function sendWelcomeMessage(phoneNumberId: string, accessToken: string, to: string) {
  const res = await callWhatsAppApi(phoneNumberId, accessToken, {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to,
    type: "interactive",
    interactive: {
      type: "button",
      header: { type: "text", text: "🎓 مرحباً بك في UniShare Bot" },
      body: {
        text:
          "احصل على دروس، TD وامتحانات *FST طنجة* بصيغة *PDF مباشرة هنا في واتساب* (يعمل على *6 بدون إنترنت عادي)!\n\n" +
          "🔍 *كيف تبحث؟*\n" +
          "• اكتب اسم المادة فقط: `analyse 1` أو `mecanique`\n" +
          "• أو اطلب مباشرة: `td 3 mecanique` أو `examen electromagnetisme`\n" +
          "• يمكنك طلب عدة ملفات معاً بإرسال أرقامها: `1 2 3` أو `الكل`\n\n" +
          "🌐 الموقع: https://unishare.page",
      },
      footer: { text: "جرّب البوت الآن بضغطة واحدة 👇" },
      action: {
        buttons: [
          { type: "reply", reply: { id: "cmd:latest", title: "📚 أحدث الملفات" } },
          { type: "reply", reply: { id: "cmd:help", title: "❓ أمثلة البحث" } },
        ],
      },
    },
  });

  if (!res.ok) {
    await sendTextMessage(
      phoneNumberId,
      accessToken,
      to,
      "مرحباً بك في *UniShare Bot* 🎓📚\n\nاكتب اسم المادة (مثل `mecanique` أو `statistiques`) أو اطلب مباشرة (`td 3 mecanique`) وسأرسل لك الـ PDF فوراً!\n\n🌐 https://unishare.page"
    );
  }
}

async function handleIncomingMessage(supabase: any, phoneNumberId: string, accessToken: string, msg: any) {
  const from = msg?.from;
  const msgId = msg?.id;
  if (!from) return;

  if (msgId) {
    await markMessageAsRead(phoneNumberId, accessToken, msgId);
  }

  // Case A: Interactive Button OR List Reply
  if (msg.type === "interactive") {
    const replyId: string =
      msg.interactive?.button_reply?.id ||
      msg.interactive?.list_reply?.id ||
      "";

    // A1. Welcome quick buttons
    if (replyId === "cmd:latest") {
      const { data: latest } = await supabase
        .from("resources")
        .select("*")
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(8);

      if (!latest || latest.length === 0) {
        await sendTextMessage(phoneNumberId, accessToken, from, "لا توجد ملفات منشورة بعد. تفقّد الموقع: https://unishare.page");
        return;
      }
      await sendSearchResultsMenu(supabase, phoneNumberId, accessToken, from, "أحدث الملفات", latest);
      return;
    }

    if (replyId === "cmd:help") {
      await sendTextMessage(
        phoneNumberId,
        accessToken,
        from,
        "💡 *أمثلة سريعة للاستخدام:*\n\n" +
          "1️⃣ *بحث بالمادة:* اكتب `mecanique` ← سأسألك هل تريد Cours أم TD أم Examens.\n" +
          "2️⃣ *طلب مباشر:* اكتب `td 3 mecanique` أو `examen electromagnetisme` ← يصلك الملف فوراً.\n" +
          "3️⃣ *تحميل عدة ملفات معاً:* بعد ظهور القائمة، أرسل `1 2 3` أو `1-4` أو كلمة `الكل`!\n\n" +
          "جرّب الآن بإرسال اسم أي مادة 👇"
      );
      return;
    }

    // A2. Category picked ("cat:courses" | "cat:td" | "cat:exams" | "cat:youtube" | "cat:all")
    if (replyId.startsWith("cat:")) {
      const chosenCat = replyId.slice(4);
      const session = await getSession(supabase, from);
      const query = session.query;
      if (!query) {
        await sendTextMessage(phoneNumberId, accessToken, from, "أرسل اسم المادة من جديد (مثلاً `mecanique`).");
        return;
      }
      const forcedCat = chosenCat === "all" ? null : chosenCat;
      const { matches } = await searchApprovedResources(supabase, query, forcedCat);
      if (matches.length === 0) {
        await sendTextMessage(phoneNumberId, accessToken, from, `لا توجد ملفات في هذه الفئة لـ « ${query} » حالياً.`);
        return;
      }
      const label = forcedCat ? `${CATEGORY_LABELS[forcedCat]} — ${query}` : query;
      await sendSearchResultsMenu(supabase, phoneNumberId, accessToken, from, label, matches);
      return;
    }

    // A3. 1-tap "Download All" inside list
    if (replyId === "batch:all") {
      const session = await getSession(supabase, from);
      const ids = session.ids.slice(0, MAX_BATCH_FILES);
      if (ids.length === 0) {
        await sendTextMessage(phoneNumberId, accessToken, from, "انتهت الجلسة، أرسل اسم المادة للبحث من جديد.");
        return;
      }
      const { data: rows } = await supabase
        .from("resources")
        .select("*")
        .in("id", ids)
        .eq("status", "approved");

      const byId = new Map((rows || []).map((r: any) => [r.id, r]));
      const ordered = ids.map((id) => byId.get(id)).filter(Boolean);
      if (ordered.length === 0) {
        await sendTextMessage(phoneNumberId, accessToken, from, "عذراً، لم أجد الملفات. جرّب البحث من جديد.");
        return;
      }
      await deliverBatch(supabase, phoneNumberId, accessToken, from, ordered);
      return;
    }

    // A4. Single resource picked ("res:<uuid>")
    if (replyId.startsWith("res:")) {
      const resourceId = replyId.slice(4);
      const { data: resource } = await supabase
        .from("resources")
        .select("*")
        .eq("id", resourceId)
        .eq("status", "approved")
        .maybeSingle();

      if (!resource) {
        await sendTextMessage(phoneNumberId, accessToken, from, "عذراً، لم يعد هذا الملف متوفراً. جرّب البحث من جديد.");
        return;
      }
      await deliverResource(supabase, phoneNumberId, accessToken, from, resource);
      return;
    }
  }

  // Case B: Voice note / Non-text messages
  if (msg.type === "audio" || msg.type === "voice") {
    await sendTextMessage(
      phoneNumberId,
      accessToken,
      from,
      "🎙️ الرسائل الصوتية غير مدعومة حالياً.\nاكتب اسم المادة نصياً فقط (مثال: `mecanique` أو `td 3 mecanique`) وسأرسل لك الملف PDF فوراً!"
    );
    return;
  }

  if (msg.type !== "text" || !msg.text?.body) {
    await sendWelcomeMessage(phoneNumberId, accessToken, from);
    return;
  }

  const body = msg.text.body.trim();

  // B1. Greeting / Help
  if (GREETING_PATTERNS.some((re) => re.test(body))) {
    await sendWelcomeMessage(phoneNumberId, accessToken, from);
    return;
  }

  // B2. "الكل" / "tous" / "all" or Multi-number reply ("1", "1 2 3", "1,2,4", "1-4")
  const session = await getSession(supabase, from);
  if (session.ids.length > 0) {
    let selectedIds: string[] | null = null;

    if (ALL_KEYWORDS.test(body)) {
      selectedIds = session.ids.slice(0, MAX_BATCH_FILES);
    } else {
      const indices = parseMultiSelection(body, session.ids.length);
      if (indices) {
        selectedIds = indices.map((i) => session.ids[i]).filter(Boolean);
      }
    }

    if (selectedIds && selectedIds.length > 0) {
      const { data: rows } = await supabase
        .from("resources")
        .select("*")
        .in("id", selectedIds)
        .eq("status", "approved");

      const byId = new Map((rows || []).map((r: any) => [r.id, r]));
      const ordered = selectedIds.map((id) => byId.get(id)).filter(Boolean);

      if (ordered.length > 0) {
        await deliverBatch(supabase, phoneNumberId, accessToken, from, ordered);
        return;
      }
    }
  }

  // B3. Smart Search Query
  const { matches, isSpecificQuery } = await searchApprovedResources(supabase, body);
  if (matches.length === 0) {
    await sendTextMessage(
      phoneNumberId,
      accessToken,
      from,
      `لم أجد ملفات مطابقة لـ « ${truncate(body, 50)} » حالياً 😕\n\nجرّب كلمة أبسط مثل:\n• \`mecanique\`\n• \`statistiques\`\n• \`electromagnetisme\`\n• \`analyse 1\`\n\nأو تصفّح كل الشعب على: https://unishare.page`
    );
    return;
  }

  // Direct Hit: If only 1 match -> send PDF immediately without asking!
  if (matches.length === 1) {
    await deliverResource(supabase, phoneNumberId, accessToken, from, matches[0]);
    return;
  }

  // Direct Hit for very specific title query (top match clearly dominates #2 by >= 5 points & matches title)
  if (isSpecificQuery && matches[0]._score >= matches[1]._score + 5 && matches[0]._titleHits >= 2) {
    await deliverResource(supabase, phoneNumberId, accessToken, from, matches[0]);
    return;
  }

  // Broad query across 2+ categories -> Ask student which category (Cours / TD / Examens / Vidéos) first!
  const distinctCategories = new Set(matches.map((m: any) => m.category));
  if (!isSpecificQuery && distinctCategories.size >= 2) {
    await sendCategoryPicker(supabase, phoneNumberId, accessToken, from, body, matches);
    return;
  }

  // Otherwise show the interactive file list (with multi-select & Download All!)
  await sendSearchResultsMenu(supabase, phoneNumberId, accessToken, from, body, matches);
}

async function processWebhookPayload(payload: any) {
  const { accessToken, phoneNumberId } = getWhatsAppConfig();
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

  if (!accessToken || !phoneNumberId || !supabaseUrl || !serviceRoleKey) {
    console.error("Missing required environment variables for whatsapp-bot.");
    return;
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  const entries = Array.isArray(payload?.entry) ? payload.entry : [];
  for (const entry of entries) {
    const changes = Array.isArray(entry?.changes) ? entry.changes : [];
    for (const change of changes) {
      const value = change?.value;
      const messages = Array.isArray(value?.messages) ? value.messages : [];
      for (const msg of messages) {
        try {
          await handleIncomingMessage(supabase, phoneNumberId, accessToken, msg);
        } catch (err) {
          console.error("Error handling WhatsApp message:", err);
        }
      }
    }
  }
}

Deno.serve(async (req: Request) => {
  const { verifyToken, appSecret } = getWhatsAppConfig();

  // 1. Meta Webhook Verification (GET)
  if (req.method === "GET") {
    const url = new URL(req.url);
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");

    if (mode === "subscribe" && verifyToken && token === verifyToken && challenge) {
      return new Response(challenge, {
        status: 200,
        headers: { "Content-Type": "text/plain" },
      });
    }
    return new Response("Forbidden", { status: 403 });
  }

  // 2. Incoming WhatsApp Webhook (POST)
  if (req.method === "POST") {
    const rawBody = await req.text();

    if (appSecret) {
      const sig = req.headers.get("x-hub-signature-256");
      const valid = await verifyMetaSignature(rawBody, sig, appSecret);
      if (!valid) {
        console.warn("Rejected webhook with invalid X-Hub-Signature-256.");
        return new Response("Invalid signature", { status: 403 });
      }
    }

    let payload: any;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return new Response("Bad Request", { status: 400 });
    }

    const task = processWebhookPayload(payload);
    if (typeof (globalThis as any).EdgeRuntime?.waitUntil === "function") {
      (globalThis as any).EdgeRuntime.waitUntil(task);
    } else {
      await task;
    }

    return new Response("EVENT_RECEIVED", { status: 200 });
  }

  return new Response("Method Not Allowed", { status: 405 });
});
