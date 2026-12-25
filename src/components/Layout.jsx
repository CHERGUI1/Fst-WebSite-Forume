import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import BrandLogo from './BrandLogo';
import { getCurrentUser } from '../data/mockData';
import {
  getActiveProfile,
  getPendingUploadsCount,
  isStaffRole,
  PENDING_CHANGED_EVENT,
  AUTH_CHANGED_EVENT,
} from '../lib/supabaseService';


const cycles = [
  { label: 'DEUST', to: '/cycles/deust' },
  { label: 'Licence', to: '/cycles/licence' },
  { label: 'Master', to: '/cycles/master' },
];

export default function Layout({ children }) {
  const [currentUser, setCurrentUser] = useState(() => getCurrentUser());
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    let active = true;
    let isStaff = false;

    const refreshPending = () => {
      if (!isStaff) return;
      getPendingUploadsCount().then((count) => {
        if (active) setPendingCount(count);
      });
    };

    const syncAuthAndPending = () => {
      getActiveProfile().then((p) => {
        if (!active) return;
        setCurrentUser(p);
        isStaff = isStaffRole(p?.role);
        if (isStaff) {
          refreshPending();
        } else {
          setPendingCount(0);
        }
      }).catch((error) => {
        console.error('Error loading active profile:', error);
        if (active) {
          setCurrentUser(null);
          setPendingCount(0);
        }
      });
    };

    syncAuthAndPending();

    const handlePendingChanged = () => {
      refreshPending();
    };
    const handleAuthChanged = () => {
      syncAuthAndPending();
    };
    window.addEventListener(PENDING_CHANGED_EVENT, handlePendingChanged);
    window.addEventListener(AUTH_CHANGED_EVENT, handleAuthChanged);

    return () => {
      active = false;
      window.removeEventListener(PENDING_CHANGED_EVENT, handlePendingChanged);
      window.removeEventListener(AUTH_CHANGED_EVENT, handleAuthChanged);
    };
  }, []);

  const [darkMode, setDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem('unishare-theme');

    if (savedTheme) return savedTheme === 'dark';

    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    localStorage.setItem('unishare-theme', darkMode ? 'dark' : 'light');
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const renderAccountLink = (isMobile = false) => (
    currentUser ? (
      <NavLink
        to="/profile"
        className={({ isActive }) => `px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold transition whitespace-nowrap flex items-center gap-1.5 ${
          isActive
            ? 'bg-blue-900 text-white dark:bg-blue-600'
            : 'bg-slate-100/80 dark:bg-zinc-800/90 md:bg-transparent md:dark:bg-transparent text-blue-900 dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-zinc-800 hover:text-blue-900 dark:hover:text-white'
        }`}
      >
        <span className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-950 flex items-center justify-center text-[10px] font-bold text-blue-900 dark:text-blue-300 flex-shrink-0">
          {currentUser.username.substring(0, 2).toUpperCase()}
        </span>
        <span className={isMobile ? 'max-w-[96px] truncate' : 'max-w-[140px] truncate'}>
          {currentUser.username}
        </span>
        {pendingCount > 0 && (
          <span
            title={`${pendingCount} document(s) en attente de validation`}
            className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold leading-none flex-shrink-0"
          >
            {pendingCount}
          </span>
        )}
      </NavLink>
    ) : (
      <NavLink
        to="/auth"
        className={({ isActive }) => `px-3 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
          isActive
            ? 'bg-blue-900 text-white dark:bg-blue-600'
            : 'bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-950'
        }`}
      >
        Connexion
      </NavLink>
    )
  );

  const renderThemeButton = () => (
    <button
      onClick={() => setDarkMode(!darkMode)}
      className="inline-flex items-center justify-center p-2 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 transition cursor-pointer flex-shrink-0"
      aria-label={darkMode ? 'Passer en mode clair' : 'Passer en mode sombre'}
      title={darkMode ? 'Mode clair' : 'Mode sombre'}
    >
      {darkMode ? (
        <svg className="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      ) : (
        <svg className="w-4 h-4 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
        </svg>
      )}
    </button>
  );

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 transition-colors duration-200">
        <header className="sticky top-0 z-40 w-full border-b border-slate-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 backdrop-blur">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-2.5 py-2.5 md:h-16 md:flex-row md:items-center md:justify-between md:py-0">
            {/* Top Row (Mobile: Logo + Account + Theme | Desktop: Logo) */}
            <div className="flex items-center justify-between gap-2">
              <Link to="/" className="inline-flex items-center flex-shrink-0">
                <BrandLogo size="md" />
              </Link>

              <div className="flex items-center gap-1.5 md:hidden">
                {renderAccountLink(true)}
                {renderThemeButton()}
              </div>
            </div>

            {/* Navigation Links (Mobile: 4-col bar with zero horizontal scroll | Desktop: centered inline nav) */}
            <nav className="grid grid-cols-4 gap-1 md:flex md:items-center md:gap-1">
              {cycles.map((cycle) => (
                <NavLink
                  key={cycle.to}
                  to={cycle.to}
                  className={({ isActive }) => (
                    `px-2 md:px-3 py-1.5 md:py-2 rounded-lg text-xs sm:text-sm font-medium text-center transition whitespace-nowrap ${
                      isActive
                        ? 'bg-blue-900 text-white dark:bg-blue-600 shadow-xs'
                        : 'text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 hover:text-blue-900 dark:hover:text-white'
                    }`
                  )}
                >
                  {cycle.label}
                </NavLink>
              ))}
              <span className="hidden md:inline-block mx-1 h-5 w-px bg-slate-200 dark:bg-zinc-800" aria-hidden="true"></span>
              <NavLink
                to="/about"
                className={({ isActive }) => (
                  `px-2 md:px-3 py-1.5 md:py-2 rounded-lg text-xs sm:text-sm font-medium text-center transition whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-900 text-white dark:bg-blue-600 shadow-xs'
                      : 'text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 hover:text-blue-900 dark:hover:text-white'
                  }`
                )}
              >
                À propos
              </NavLink>
            </nav>

            {/* Desktop Right Actions (Account + Theme) */}
            <div className="hidden md:flex items-center gap-2">
              {renderAccountLink(false)}
              {renderThemeButton()}
            </div>
          </div>
        </header>
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>

        <footer className="mt-12 border-t border-slate-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 sm:gap-8">
              {/* Brand */}
              <div className="col-span-2 sm:col-span-1 space-y-2">
                <Link to="/" className="inline-flex items-center">
                  <BrandLogo size="sm" />
                </Link>
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed max-w-sm">
                  Bibliothèque académique collaborative pour les étudiants — cours, TD, examens corrigés et vidéos classés par cycle et filière.
                </p>
              </div>

              {/* Cycles */}
              <div className="space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  Cycles d&apos;études
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm">
                  {cycles.map((cycle) => (
                    <li key={cycle.to}>
                      <Link
                        to={cycle.to}
                        className="text-slate-600 dark:text-zinc-300 hover:text-blue-900 dark:hover:text-blue-400 transition"
                      >
                        {cycle.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Navigation utile */}
              <div className="space-y-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  Plateforme
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm">
                  <li>
                    <Link to="/" className="text-slate-600 dark:text-zinc-300 hover:text-blue-900 dark:hover:text-blue-400 transition">
                      Accueil &amp; Recherche
                    </Link>
                  </li>
                  <li>
                    <Link to="/about" className="text-slate-600 dark:text-zinc-300 hover:text-blue-900 dark:hover:text-blue-400 transition">
                      À propos &amp; FAQ
                    </Link>
                  </li>
                  <li>
                    <Link
                      to={currentUser ? '/profile' : '/auth'}
                      className="text-slate-600 dark:text-zinc-300 hover:text-blue-900 dark:hover:text-blue-400 transition"
                    >
                      {currentUser ? 'Mon espace' : 'Connexion / Inscription'}
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-6 sm:mt-8 pt-4 sm:pt-5 border-t border-slate-200/80 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-1.5 text-[11px] sm:text-xs text-slate-400 dark:text-zinc-500">
              <p>&copy; {new Date().getFullYear()} UniShare. Plateforme étudiante collaborative.</p>
              <p>Accès libre &amp; gratuit • Pensé pour mobile</p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
