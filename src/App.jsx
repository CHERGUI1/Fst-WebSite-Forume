import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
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
