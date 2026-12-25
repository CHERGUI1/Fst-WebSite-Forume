// Lightweight, crisp vector illustrations matching UniShare's Blue / Slate / Dark theme

export function PlatformOverviewIllustration() {
  return (
    <svg
      viewBox="0 0 640 360"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto rounded-2xl border border-slate-200 dark:border-zinc-700/80 shadow-md bg-slate-50 dark:bg-zinc-900"
      role="img"
      aria-label="Illustration de la plateforme UniShare sur ordinateur et téléphone"
    >
      <defs>
        <linearGradient id="uniBg" x1="0" y1="0" x2="640" y2="360" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.10" />
          <stop offset="100%" stopColor="#2563eb" stopOpacity="0.04" />
        </linearGradient>
        <linearGradient id="uniAccent" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e3a8a" />
          <stop offset="100%" stopColor="#2563eb" />
        </linearGradient>
      </defs>

      <rect width="640" height="360" fill="url(#uniBg)" />
      <circle cx="560" cy="60" r="90" fill="#2563eb" fillOpacity="0.08" />
      <circle cx="70" cy="310" r="80" fill="#1e3a8a" fillOpacity="0.08" />

      {/* Desktop Browser Window */}
      <g transform="translate(36, 36)">
        <rect width="420" height="278" rx="18" className="fill-white dark:fill-zinc-800" stroke="#cbd5e1" strokeOpacity="0.45" strokeWidth="1.5" />
        {/* Window top bar */}
        <path d="M0 18C0 8.05887 8.05887 0 18 0H402C411.941 0 420 8.05887 420 18V40H0V18Z" className="fill-slate-100 dark:fill-zinc-900/80" />
        <circle cx="20" cy="20" r="4.5" fill="#f87171" />
        <circle cx="35" cy="20" r="4.5" fill="#fbbf24" />
        <circle cx="50" cy="20" r="4.5" fill="#34d399" />
        <rect x="74" y="12" width="160" height="16" rx="8" className="fill-white dark:fill-zinc-800" />
        <text x="90" y="23.5" fontSize="9" fontWeight="700" fill="#1e3a8a" className="dark:fill-blue-400">unishare • DEUST / LST / MST</text>

        {/* Search bar inside window */}
        <rect x="24" y="56" width="372" height="28" rx="8" className="fill-slate-100 dark:fill-zinc-900" />
        <circle cx="40" cy="70" r="5" stroke="#64748b" strokeWidth="1.6" />
        <line x1="44" y1="74" x2="48" y2="78" stroke="#64748b" strokeWidth="1.6" strokeLinecap="round" />
        <text x="56" y="73.5" fontSize="10" fill="#94a3b8">Rechercher un cours, TD, examen, module...</text>

        {/* Cycle Pills */}
        <rect x="24" y="96" width="66" height="22" rx="7" fill="url(#uniAccent)" />
        <text x="39" y="110.5" fontSize="9.5" fontWeight="700" fill="#ffffff">DEUST</text>

        <rect x="98" y="96" width="76" height="22" rx="7" className="fill-slate-100 dark:fill-zinc-700" />
        <text x="112" y="110.5" fontSize="9.5" fontWeight="600" className="fill-slate-600 dark:fill-zinc-200">Licence</text>

        <rect x="182" y="96" width="70" height="22" rx="7" className="fill-slate-100 dark:fill-zinc-700" />
        <text x="198" y="110.5" fontSize="9.5" fontWeight="600" className="fill-slate-600 dark:fill-zinc-200">Master</text>

        {/* 4 Resource Cards Grid */}
        {[
          { x: 24, y: 132, tag: 'COURS', title: 'Analyse 1 — Chap. 1', color: '#1e3a8a', badgeBg: '#dbeafe' },
          { x: 218, y: 132, tag: 'TD', title: 'Série TD 2 + Corrigé', color: '#047857', badgeBg: '#d1fae5' },
          { x: 24, y: 202, tag: 'EXAMEN', title: 'Contrôle Continu 2025', color: '#b45309', badgeBg: '#fef3c7' },
          { x: 218, y: 202, tag: 'VIDÉO', title: 'Algèbre Linéaire (20m)', color: '#b91c1c', badgeBg: '#fee2e2' },
        ].map((card) => (
          <g key={card.tag} transform={`translate(${card.x}, ${card.y})`}>
            <rect width="178" height="58" rx="10" className="fill-slate-50 dark:fill-zinc-900/70" stroke="#cbd5e1" strokeOpacity="0.4" />
            <rect x="10" y="10" width="46" height="15" rx="4" fill={card.badgeBg} />
            <text x="16" y="20.5" fontSize="7.5" fontWeight="800" fill={card.color}>{card.tag}</text>
            <text x="10" y="40" fontSize="10" fontWeight="700" className="fill-slate-800 dark:fill-zinc-100">{card.title}</text>
            <text x="10" y="51" fontSize="8" fill="#94a3b8">PDF • Aperçu &amp; Téléchargement</text>
          </g>
        ))}
      </g>

      {/* Mobile Phone Overlay (Mobile-First highlight) */}
      <g transform="translate(426, 76)">
        <rect width="176" height="252" rx="26" className="fill-zinc-900 dark:fill-zinc-950" stroke="#3b82f6" strokeOpacity="0.45" strokeWidth="2" />
        <rect x="10" y="12" width="156" height="228" rx="18" className="fill-white dark:fill-zinc-800" />
        {/* Notch */}
        <rect x="64" y="18" width="48" height="6" rx="3" className="fill-slate-200 dark:fill-zinc-700" />

        {/* Mobile Header */}
        <rect x="20" y="34" width="136" height="28" rx="8" fill="url(#uniAccent)" />
        <text x="30" y="51.5" fontSize="9.5" fontWeight="700" fill="#ffffff">Mes modules • GINFO S1</text>

        {/* Mobile Preview Sheet */}
        <rect x="20" y="72" width="136" height="114" rx="10" className="fill-slate-50 dark:fill-zinc-900" stroke="#cbd5e1" strokeOpacity="0.4" />
        <rect x="32" y="84" width="76" height="7" rx="3.5" fill="#1e3a8a" fillOpacity="0.7" />
        <rect x="32" y="99" width="112" height="5" rx="2.5" fill="#94a3b8" fillOpacity="0.5" />
        <rect x="32" y="110" width="96" height="5" rx="2.5" fill="#94a3b8" fillOpacity="0.4" />
        <rect x="32" y="121" width="108" height="5" rx="2.5" fill="#94a3b8" fillOpacity="0.4" />
        <rect x="32" y="136" width="82" height="24" rx="6" fill="#dbeafe" />
        <text x="43" y="151.5" fontSize="8.5" fontWeight="700" fill="#1e3a8a">∫ f(x) dx = ...</text>

        {/* Mobile Download Button */}
        <rect x="20" y="198" width="136" height="30" rx="9" fill="#059669" />
        <text x="53" y="216.5" fontSize="10" fontWeight="700" fill="#ffffff">Télécharger</text>
      </g>
    </svg>
  );
}

export function WorkflowIllustration() {
  const steps = [
    {
      num: '01',
      title: 'Partage étudiant',
      desc: 'Un étudiant dépose un PDF ou un lien',
      accent: '#2563eb',
      bg: '#eff6ff',
      x: 24,
    },
    {
      num: '02',
      title: 'Validation rapide',
      desc: 'Un modérateur vérifie et classe le fichier',
      accent: '#d97706',
      bg: '#fffbeb',
      x: 232,
    },
    {
      num: '03',
      title: 'Accès libre',
      desc: 'Disponible pour tous sur mobile & PC',
      accent: '#059669',
      bg: '#ecfdf5',
      x: 440,
    },
  ];

  return (
    <svg
      viewBox="0 0 640 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto rounded-2xl border border-slate-200 dark:border-zinc-700/80 bg-white dark:bg-zinc-800/80 shadow-xs"
      role="img"
      aria-label="Schéma du fonctionnement collaboratif en trois étapes : partage, validation, accès libre"
    >
      {/* Connectors */}
      <line x1="204" y1="95" x2="226" y2="95" stroke="#94a3b8" strokeWidth="2" strokeDasharray="4 4" />
      <path d="M222 90L228 95L222 100" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      <line x1="412" y1="95" x2="434" y2="95" stroke="#94a3b8" strokeWidth="2" strokeDasharray="4 4" />
      <path d="M430 90L436 95L430 100" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      {steps.map((step) => (
        <g key={step.num} transform={`translate(${step.x}, 24)`}>
          <rect width="176" height="142" rx="16" className="fill-slate-50 dark:fill-zinc-900/70" stroke="#cbd5e1" strokeOpacity="0.45" />
          <rect x="16" y="18" width="38" height="24" rx="8" fill={step.bg} />
          <text x="27" y="34" fontSize="11" fontWeight="800" fill={step.accent}>{step.num}</text>
          <text x="16" y="70" fontSize="13" fontWeight="700" className="fill-slate-900 dark:fill-white">{step.title}</text>
          <text x="16" y="92" fontSize="10" className="fill-slate-500 dark:fill-zinc-400">
            {step.desc.slice(0, 26)}
          </text>
          <text x="16" y="107" fontSize="10" className="fill-slate-500 dark:fill-zinc-400">
            {step.desc.slice(26).trim()}
          </text>
          <rect x="16" y="122" width="144" height="4" rx="2" fill={step.accent} fillOpacity="0.25" />
          <rect x="16" y="122" width="64" height="4" rx="2" fill={step.accent} />
        </g>
      ))}
    </svg>
  );
}
