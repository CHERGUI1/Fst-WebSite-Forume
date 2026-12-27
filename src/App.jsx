import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import Navigation from './components/Navigation';
import Home from './pages/Home';

// Lazy-loaded pages for faster initial load on mobile devices
const About = lazy(() => import('./pages/About'));
const Auth = lazy(() => import('./pages/Auth'));
const Profile = lazy(() => import('./pages/Profile'));
const Specialization = lazy(() => import('./pages/Specialization'));
const Semester = lazy(() => import('./pages/Semester'));
const Subject = lazy(() => import('./pages/Subject'));
const ResourceDetail = lazy(() => import('./pages/ResourceDetail'));
const AdminUsers = lazy(() => import('./pages/AdminUsers'));
const AdminUploads = lazy(() => import('./pages/AdminUploads'));
const AdminFilieres = lazy(() => import('./pages/AdminFilieres'));

function getPageTitle(pathname) {
  if (pathname === '/') return 'UniShare — Bibliothèque académique collaborative';
  if (pathname === '/about') return 'À propos & FAQ — UniShare';
  if (pathname === '/auth') return 'Connexion — UniShare';
  if (pathname === '/profile') return 'Mon espace — UniShare';
  if (pathname === '/cycles/deust') return 'DEUST (Tronc Commun) — UniShare';
  if (pathname === '/cycles/licence') return 'Licence (LST) — UniShare';
  if (pathname === '/cycles/master') return 'Master (MST) — UniShare';
  if (pathname.startsWith('/admin/uploads')) return 'Validation des fichiers — UniShare';
  if (pathname.startsWith('/admin/users')) return 'Gestion des utilisateurs — UniShare';
  if (pathname.startsWith('/admin/filieres')) return 'Gestion des filières — UniShare';
  if (pathname.startsWith('/specializations/')) {
    const parts = pathname.split('/').filter(Boolean);
    const specLabel = (parts[1] || '').toUpperCase();
    const semLabel = parts[3] ? ` • ${parts[3]}` : '';
    return `${specLabel}${semLabel} — UniShare`;
  }
  return 'UniShare — Bibliothèque académique collaborative';
}

function RouteEffects() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    document.title = getPageTitle(pathname);

    if (hash) {
      const targetId = hash.slice(1);
      requestAnimationFrame(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
      return;
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}

function PageLoader() {
  return (
    <div className="flex items-center justify-center py-16 text-sm text-slate-400 dark:text-zinc-500">
      Chargement...
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <RouteEffects />
      <Layout>
        <Navigation />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/cycles/:cycleId" element={<Home />} />
            <Route path="/specializations/:specId" element={<Specialization />} />
            <Route path="/specializations/:specId/semesters/:semesterId" element={<Semester />} />
            <Route path="/specializations/:specId/semesters/:semesterId/subjects/:subjectId" element={<Subject />} />
            <Route path="/specializations/:specId/semesters/:semesterId/subjects/:subjectId/resources/:category/:resourceId" element={<ResourceDetail />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/uploads" element={<AdminUploads />} />
            <Route path="/admin/filieres" element={<AdminFilieres />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </Layout>
    </BrowserRouter>
  );
}
