// Lightweight SVG illustrations, domain icons, and functional color tokens for UniShare.
// Keeps UI crisp, scannable, and dark/light-mode native with zero external image bloat.

export const CYCLE_THEMES = {
  deust: {
    id: 'deust',
    accentBar: 'from-blue-700 to-blue-500 dark:from-blue-500 dark:to-sky-400',
    iconBox: 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-100 dark:border-blue-900/70',
    badge: 'bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-300',
    text: 'text-blue-900 dark:text-blue-400',
    borderHover: 'hover:border-blue-700/60 dark:hover:border-blue-500/70',
    bannerBg: 'from-blue-50/90 via-white to-sky-50/60 dark:from-blue-950/35 dark:via-zinc-800/90 dark:to-zinc-800',
    semBadgeHover: 'group-hover:bg-blue-900 dark:group-hover:bg-blue-600 group-hover:text-white',
    semBadge: 'bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-300',
  },
  licence: {
    id: 'licence',
    accentBar: 'from-emerald-600 to-teal-500 dark:from-emerald-500 dark:to-teal-400',
    iconBox: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-100 dark:border-emerald-900/70',
    badge: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300',
    text: 'text-emerald-800 dark:text-emerald-400',
    borderHover: 'hover:border-emerald-600/60 dark:hover:border-emerald-500/70',
    bannerBg: 'from-emerald-50/85 via-white to-teal-50/50 dark:from-emerald-950/30 dark:via-zinc-800/90 dark:to-zinc-800',
    semBadgeHover: 'group-hover:bg-emerald-700 dark:group-hover:bg-emerald-600 group-hover:text-white',
    semBadge: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300',
  },
  master: {
    id: 'master',
    accentBar: 'from-violet-700 to-indigo-500 dark:from-violet-500 dark:to-indigo-400',
    iconBox: 'bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 border-violet-100 dark:border-violet-900/70',
    badge: 'bg-violet-50 dark:bg-violet-950/50 text-violet-800 dark:text-violet-300',
    text: 'text-violet-800 dark:text-violet-400',
    borderHover: 'hover:border-violet-600/60 dark:hover:border-violet-500/70',
    bannerBg: 'from-violet-50/85 via-white to-indigo-50/50 dark:from-violet-950/30 dark:via-zinc-800/90 dark:to-zinc-800',
    semBadgeHover: 'group-hover:bg-violet-700 dark:group-hover:bg-violet-600 group-hover:text-white',
    semBadge: 'bg-violet-50 dark:bg-violet-950/50 text-violet-800 dark:text-violet-300',
  },
};

export function getCycleTheme(cycleId) {
  return CYCLE_THEMES[cycleId] || CYCLE_THEMES.deust;
}

export const CATEGORY_THEMES = {
  courses: {
    key: 'courses',
    label: 'Cours',
    badge: 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/60',
    topBar: 'bg-blue-600 dark:bg-blue-500',
    dot: 'bg-blue-600 dark:bg-blue-400',
    sectionText: 'text-blue-900 dark:text-blue-400',
    hoverBorder: 'hover:border-blue-500/60 dark:hover:border-blue-500/70',
  },
  td: {
    key: 'td',
    label: 'TD',
    badge: 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60',
    topBar: 'bg-amber-500 dark:bg-amber-400',
    dot: 'bg-amber-500 dark:bg-amber-400',
    sectionText: 'text-amber-700 dark:text-amber-400',
    hoverBorder: 'hover:border-amber-500/60 dark:hover:border-amber-500/70',
  },
  exams: {
    key: 'exams',
    label: 'Examen',
    badge: 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/60',
    topBar: 'bg-rose-600 dark:bg-rose-500',
    dot: 'bg-rose-600 dark:bg-rose-400',
    sectionText: 'text-rose-700 dark:text-rose-400',
    hoverBorder: 'hover:border-rose-500/60 dark:hover:border-rose-500/70',
  },
  youtube: {
    key: 'youtube',
    label: 'Vidéo',
    badge: 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200/80 dark:border-red-800/60',
    topBar: 'bg-red-600 dark:bg-red-500',
    dot: 'bg-red-600 dark:bg-red-400',
    sectionText: 'text-red-700 dark:text-red-400',
    hoverBorder: 'hover:border-red-500/60 dark:hover:border-red-500/70',
  },
};

export function getCategoryTheme(categoryOrType) {
  const normalized = (categoryOrType || '').toLowerCase();
  if (normalized === 'td' || normalized.includes('travaux')) return CATEGORY_THEMES.td;
  if (normalized === 'exams' || normalized.includes('exam')) return CATEGORY_THEMES.exams;
  if (normalized === 'youtube' || normalized.includes('vid')) return CATEGORY_THEMES.youtube;
  return CATEGORY_THEMES.courses;
}

export function CycleIcon({ cycleId, className = 'w-5 h-5' }) {
  if (cycleId === 'licence') {
    return (
      <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 14l9-5-9-5-9 5 9 5z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
      </svg>
    );
  }
  if (cycleId === 'master') {
    return (
      <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23-.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
      </svg>
    );
  }
  // DEUST default: stacked academic foundations
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
  );
}

export function FiliereIcon({ id = '', name = '', className = 'w-5 h-5' }) {
  const key = `${id} ${name}`.toLowerCase();

  // Informatique / IA / Cybersécurité / Développement
  if (
    key.includes('ginfo') ||
    key.includes('idai') ||
    key.includes('idia') ||
    key.includes('sic') ||
    key.includes('info') ||
    key.includes('cyber') ||
    key.includes('logiciel') ||
    id === 'lst-id'
  ) {
    return (
      <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
      </svg>
    );
  }
  // Géosciences / Environnement / Risques Naturels / Urbanisme
  if (key.includes('gegeo') || key.includes('rrn') || key.includes('iuti') || key.includes('geo') || key.includes('environ')) {
    return (
      <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    );
  }
  // Biologie / Chimie / Procédés / TAC
  if (
    key.includes('gbio') ||
    key.includes('gchim') ||
    key.includes('biotech') ||
    key.includes('bio') ||
    key.includes('chim') ||
    key.includes('tac') ||
    key.includes('procéd') ||
    id === 'lst-bs' ||
    id === 'lst-bv' ||
    id === 'lst-gp'
  ) {
    return (
      <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
      </svg>
    );
  }
  // Électrique / Énergétique / Systèmes Embarqués / Physique
  if (
    key.includes('gese') ||
    key.includes('gel') ||
    key.includes('gphys') ||
    key.includes('elec') ||
    key.includes('énerg') ||
    key.includes('energ') ||
    key.includes('embarq') ||
    id === 'lst-se' ||
    id === 'lst-gen'
  ) {
    return (
      <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    );
  }
  // Mécanique / Industriel / Civil / Matériaux / Productique
  if (
    key.includes('gmsi') ||
    key.includes('dip') ||
    key.includes('sgma') ||
    key.includes('meca') ||
    key.includes('méca') ||
    key.includes('indus') ||
    key.includes('civil') ||
    id === 'lst-gd' ||
    id === 'lst-gc' ||
    id === 'mst-gc'
  ) {
    return (
      <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    );
  }
  // Mathématiques / Sciences des Données / Statistique (MSD, GM, SSD, MASA)
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25" />
      <circle cx="7" cy="7" r="2.25" strokeWidth="1.8" />
      <circle cx="17" cy="17" r="2.25" strokeWidth="1.8" />
    </svg>
  );
}

export function CategoryIcon({ category, className = 'w-4 h-4' }) {
  const key = (category || '').toLowerCase();
  if (key === 'td' || key.includes('travaux')) {
    return (
      <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </svg>
    );
  }
  if (key === 'exams' || key.includes('exam')) {
    return (
      <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    );
  }
  if (key === 'youtube' || key.includes('vid')) {
    return (
      <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    );
  }
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.9" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
  );
}

// Compact hero vector illustration shown subtly beside the Hero on larger screens
export function HeroStudyIllustration({ className = 'w-full h-auto' }) {
  return (
    <svg
      viewBox="0 0 380 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Illustration de ressources académiques organisées"
    >
      <defs>
        <linearGradient id="heroCardGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e3a8a" />
          <stop offset="100%" stopColor="#2563eb" />
        </linearGradient>
        <linearGradient id="heroGlow" x1="0" y1="0" x2="380" y2="260" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#10b981" stopOpacity="0.08" />
        </linearGradient>
      </defs>

      {/* Soft backdrop shape */}
      <rect x="18" y="18" width="344" height="224" rx="28" fill="url(#heroGlow)" />
      <circle cx="320" cy="54" r="36" fill="#2563eb" fillOpacity="0.10" />
      <circle cx="62" cy="212" r="32" fill="#10b981" fillOpacity="0.10" />

      {/* Back stacked sheet (Examen) */}
      <g transform="translate(150, 30) rotate(4)">
        <rect width="184" height="122" rx="16" className="fill-white dark:fill-zinc-800" stroke="#fda4af" strokeOpacity="0.65" strokeWidth="1.5" />
        <rect x="14" y="14" width="54" height="16" rx="5" className="fill-rose-100 dark:fill-rose-950" />
        <text x="23" y="25" fontSize="8.5" fontWeight="800" className="fill-rose-700 dark:fill-rose-300">EXAMEN</text>
        <rect x="14" y="42" width="136" height="8" rx="4" className="fill-slate-200 dark:fill-zinc-700" />
        <rect x="14" y="58" width="106" height="6" rx="3" className="fill-slate-100 dark:fill-zinc-700/70" />
        <rect x="14" y="72" width="122" height="6" rx="3" className="fill-slate-100 dark:fill-zinc-700/70" />
        <rect x="14" y="92" width="66" height="16" rx="6" className="fill-emerald-100 dark:fill-emerald-950" />
        <text x="22" y="103" fontSize="8" fontWeight="700" className="fill-emerald-700 dark:fill-emerald-300">+ Corrigé</text>
      </g>

      {/* Main foreground card (Cours PDF) */}
      <g transform="translate(36, 56)">
        <rect width="212" height="148" rx="18" className="fill-white dark:fill-zinc-800" stroke="#93c5fd" strokeOpacity="0.65" strokeWidth="1.5" />
        <rect x="0" y="0" width="212" height="6" rx="3" fill="url(#heroCardGrad)" />
        <rect x="16" y="20" width="48" height="18" rx="6" className="fill-blue-100 dark:fill-blue-950" />
        <text x="25" y="32" fontSize="9" fontWeight="800" className="fill-blue-900 dark:fill-blue-300">COURS</text>
        <text x="172" y="32" fontSize="9" fontWeight="700" className="fill-slate-400 dark:fill-zinc-500">PDF</text>

        <text x="16" y="60" fontSize="12.5" fontWeight="800" className="fill-slate-900 dark:fill-white">Analyse &amp; Algèbre</text>
        <text x="16" y="76" fontSize="9.5" className="fill-slate-500 dark:fill-zinc-400">DEUST • GINFO S1 • Validé</text>

        {/* Mini formula highlight */}
        <rect x="16" y="88" width="180" height="28" rx="8" className="fill-slate-50 dark:fill-zinc-900/90" stroke="#cbd5e1" strokeOpacity="0.45" />
        <text x="28" y="106" fontSize="10" fontWeight="700" className="fill-blue-900 dark:fill-blue-400">lim (x→0) sin(x)/x = 1</text>

        {/* Bottom bar */}
        <circle cx="24" cy="132" r="4" fill="#10b981" />
        <text x="34" y="135" fontSize="8.5" fontWeight="600" className="fill-slate-500 dark:fill-zinc-400">Aperçu instantané</text>
        <rect x="138" y="123" width="58" height="17" rx="6" fill="url(#heroCardGrad)" />
        <text x="150" y="134.5" fontSize="8.5" fontWeight="700" fill="#ffffff">Ouvrir</text>
      </g>

      {/* Floating TD Pill Card */}
      <g transform="translate(186, 166)">
        <rect width="160" height="58" rx="14" className="fill-white dark:fill-zinc-800" stroke="#fcd34d" strokeOpacity="0.7" strokeWidth="1.5" />
        <rect x="12" y="12" width="32" height="32" rx="10" className="fill-amber-100 dark:fill-amber-950/70" />
        <text x="21" y="32" fontSize="11" fontWeight="800" className="fill-amber-700 dark:fill-amber-300">TD</text>
        <text x="54" y="27" fontSize="10.5" fontWeight="700" className="fill-slate-900 dark:fill-white">Série TD n°3</text>
        <text x="54" y="42" fontSize="8.5" className="fill-slate-500 dark:fill-zinc-400">👍 24 utiles • PDF</text>
      </g>
    </svg>
  );
}

// Clean minimalist vector empty states
export function EmptyStateIllustration({ variant = 'resources', className = 'w-28 h-24 mx-auto' }) {
  if (variant === 'search') {
    return (
      <svg viewBox="0 0 120 96" fill="none" className={className} aria-hidden="true">
        <circle cx="52" cy="44" r="24" className="fill-blue-50 dark:fill-blue-950/40 stroke-blue-300 dark:stroke-blue-700" strokeWidth="2" />
        <circle cx="52" cy="44" r="14" className="stroke-blue-600 dark:stroke-blue-400" strokeWidth="2.5" />
        <line x1="63" y1="55" x2="78" y2="70" className="stroke-blue-600 dark:stroke-blue-400" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="90" cy="28" r="4" className="fill-amber-400/70" />
        <circle cx="24" cy="68" r="3" className="fill-emerald-400/70" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 96" fill="none" className={className} aria-hidden="true">
      <rect x="26" y="16" width="60" height="68" rx="12" className="fill-slate-100 dark:fill-zinc-800 stroke-slate-300 dark:stroke-zinc-600" strokeWidth="1.8" />
      <rect x="34" y="24" width="60" height="60" rx="12" className="fill-white dark:fill-zinc-900 stroke-blue-300 dark:stroke-blue-800" strokeWidth="1.8" />
      <rect x="44" y="38" width="28" height="6" rx="3" className="fill-blue-200 dark:fill-blue-900" />
      <rect x="44" y="50" width="40" height="4.5" rx="2.25" className="fill-slate-200 dark:fill-zinc-700" />
      <rect x="44" y="60" width="32" height="4.5" rx="2.25" className="fill-slate-200 dark:fill-zinc-700" />
      <circle cx="88" cy="26" r="9" className="fill-blue-600 dark:fill-blue-500" />
      <path d="M88 22.5V29.5M84.5 26H91.5" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
