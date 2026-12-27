import { useId } from 'react';

export default function BrandLogo({ size = 'md', showText = true }) {
  const uid = useId();
  const gradId = `uniLogoGrad-${uid}`;
  const strokeId = `uniLogoStroke-${uid}`;
  const dim = size === 'lg' ? 'w-12 h-12' : size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  const textSize = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${dim} flex-shrink-0 drop-shadow-xs`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1e3a8a" />
            <stop offset="55%" stopColor="#1d4ed8" />
            <stop offset="100%" stopColor="#2563eb" />
          </linearGradient>
          <linearGradient id={strokeId} x1="16" y1="16" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#dbeafe" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill={`url(#${gradId})`} />
        <path
          d="M16 4H48C54.6274 4 60 9.37258 60 16V20C44 26 20 26 4 20V16C4 9.37258 9.37258 4 16 4Z"
          fill="#ffffff"
          fillOpacity="0.08"
        />
        <path
          d="M19 19V34.5C19 42.5081 24.8203 48 32 48C39.1797 48 45 42.5081 45 34.5V19"
          stroke={`url(#${strokeId})`}
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="21" r="4" fill="#60a5fa" />
        <circle cx="32" cy="21" r="2" fill="#ffffff" />
      </svg>
      {showText && (
        <span className={`font-bold ${textSize} tracking-tight text-slate-900 dark:text-white`}>
          Uni<span className="text-blue-700 dark:text-blue-400">Share</span>
        </span>
      )}
    </span>
  );
}
