import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlatformOverviewIllustration, WorkflowIllustration } from '../components/AboutIllustrations';
import { getFilieres, getAllSubjects, getSearchableApprovedResources, getActiveProfile } from '../lib/supabaseService';
import { getFilieres as getLocalFilieres, getUploadedResources } from '../data/mockData';
import { isSupabaseConfigured } from '../lib/supabase';

const faqs = [
  {
    q: 'Dois-je créer un compte pour consulter ou télécharger les cours ?',
    a: 'Non ! La consultation, la recherche, l’aperçu intégré et le téléchargement de toutes les ressources validées sont 100 % libres et gratuits, sans compte.',
  },
  {
    q: 'Quand ai-je besoin d’un compte étudiant ?',
    a: 'Un compte est uniquement nécessaire si vous souhaitez partager un cours, un TD, un examen ou participer aux discussions du forum d’un module.',
  },
  {
    q: 'Pourquoi mon fichier n’apparaît-il pas immédiatement après l’envoi ?',
    a: 'Chaque ressource envoyée par un étudiant passe par une validation rapide par un modérateur afin d’assurer des documents lisibles, bien classés et conformes au module.',
  },
  {
    q: 'Le site fonctionne-t-il bien sur téléphone ?',
    a: 'Oui, UniShare est conçu en priorité pour les étudiants sur mobile : navigation rapide par cycle et semestre, filtres par catégorie et aperçu instantané des documents.',
  },
];

export default function About() {
  const [stats, setStats] = useState({
    filieres: getLocalFilieres().length,
    subjects: 240,
    resources: 0,
  });
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      getFilieres().catch(() => getLocalFilieres()),
      getAllSubjects().catch(() => []),
      isSupabaseConfigured
        ? getSearchableApprovedResources().catch(() => [])
        : Promise.resolve(getUploadedResources().filter((r) => r.status === 'approved')),
      getActiveProfile().catch(() => null),
    ]).then(([filieres, subjects, resources, profile]) => {
      if (!active) return;
      setStats({
        filieres: filieres.length,
        subjects: subjects.length,
        resources: resources.length,
      });
      setIsLoggedIn(Boolean(profile));
    });
    return () => { active = false; };
  }, []);

  return (
    <div className="max-w-5xl mx-auto space-y-16 py-6">
      {/* قسم العنوان التعريفي + الرسم التوضيحي الرئيسي */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center relative">
        <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-72 h-72 bg-blue-900/10 dark:bg-blue-600/10 rounded-full blur-3xl -z-10" />

        <div className="space-y-5 text-center lg:text-left">
          <span className="inline-flex text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-300 border border-blue-100 dark:border-blue-900/50">
            À propos d&apos;UniShare
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-900 dark:from-white dark:via-blue-200 dark:to-indigo-300 bg-clip-text text-transparent leading-tight">
            Partager le savoir, propulser l&apos;excellence.
          </h1>
          <p className="text-base sm:text-lg text-slate-500 dark:text-zinc-400 leading-relaxed">
            UniShare est une plateforme étudiante collaborative dédiée aux cycles <strong>DEUST</strong>, <strong>Licence (LST)</strong> et <strong>Master (MST)</strong>. Elle centralise les cours, TD, examens corrigés et vidéos dans une interface légère et rapide.
          </p>
          <div className="flex flex-wrap gap-3 justify-center lg:justify-start pt-1">
            <Link
              to="/cycles/deust"
              className="px-5 py-2.5 rounded-xl bg-blue-900 dark:bg-blue-600 text-white font-semibold hover:bg-blue-800 dark:hover:bg-blue-500 transition shadow-sm text-sm"
            >
              Explorer les filières
            </Link>
            <Link
              to={isLoggedIn ? '/profile' : '/auth'}
              className="px-5 py-2.5 rounded-xl bg-white dark:bg-zinc-800 text-slate-800 dark:text-zinc-100 font-semibold hover:bg-slate-100 dark:hover:bg-zinc-700 transition text-sm border border-slate-200 dark:border-zinc-700"
            >
              {isLoggedIn ? 'Mon espace' : 'Partager un cours'}
            </Link>
          </div>
        </div>

        <div>
          <PlatformOverviewIllustration />
        </div>
      </section>

      {/* كروت المهام والقيم */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            title: 'Accès Direct & Rapide',
            description: 'Retrouvez vos cours, TD et examens en quelques clics, classés clairement par cycle, filière, semestre et module — sur ordinateur comme sur mobile.',
            icon: (
              <svg className="w-6 h-6 text-blue-900 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            ),
          },
          {
            title: 'Entraide Étudiante',
            description: 'Une plateforme construite par les étudiants, pour les étudiants. Chaque ressource partagée aujourd’hui aide les promotions actuelles et futures.',
            icon: (
              <svg className="w-6 h-6 text-indigo-900 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            ),
          },
          {
            title: 'Contenu Vérifié',
            description: 'Chaque document soumis est contrôlé par un modérateur avant sa mise en ligne afin de garantir des supports fiables et bien organisés.',
            icon: (
              <svg className="w-6 h-6 text-emerald-900 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            ),
          },
        ].map((card) => (
          <div key={card.title} className="p-6 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 rounded-2xl hover:shadow-md transition flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-zinc-900 flex items-center justify-center border border-slate-100 dark:border-zinc-800/80">
                {card.icon}
              </div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">{card.title}</h3>
              <p className="text-sm text-slate-500 dark:text-zinc-400 leading-relaxed">{card.description}</p>
            </div>
          </div>
        ))}
      </section>

      {/* كيف يعمل الموقع (رسم بياني توضيحي) */}
      <section className="space-y-5">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Comment fonctionne UniShare ?
          </h2>
          <p className="text-sm text-slate-500 dark:text-zinc-400 mt-2">
            Un cycle simple en trois étapes pour garder des ressources propres, fiables et accessibles à tous.
          </p>
        </div>
        <WorkflowIllustration />
      </section>

      {/* الإحصائيات الحقيقية والفلسفة */}
      <section className="bg-slate-900 dark:bg-zinc-950 text-white rounded-3xl p-8 sm:p-12 relative overflow-hidden shadow-xl">
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-5">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Notre Philosophie</h2>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Nous pensons que la réussite universitaire est plus belle lorsqu’elle est partagée. En supprimant les groupes dispersés et les fichiers perdus, UniShare permet à chaque étudiant de se concentrer sur l’essentiel : comprendre et réussir.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {['100 % Gratuit', 'Sans publicité', 'Pensé pour mobile', 'Validation humaine'].map((val) => (
                <span key={val} className="text-xs font-semibold px-3 py-1 rounded-full bg-white/10 text-white border border-white/10">
                  {val}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-center">
            {[
              { label: 'Filières', val: String(stats.filieres) },
              { label: 'Modules', val: String(stats.subjects) },
              { label: 'Ressources validées', val: String(stats.resources) },
              { label: 'Accès étudiant', val: 'Gratuit' },
            ].map((stat) => (
              <div key={stat.label} className="p-4 bg-white/5 border border-white/10 rounded-2xl">
                <div className="text-2xl font-extrabold text-blue-400">{stat.val}</div>
                <div className="text-xs text-slate-400 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* الأسئلة الشائعة (FAQ) */}
      <section className="space-y-6">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Questions fréquentes</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {faqs.map((item) => (
            <div key={item.q} className="p-5 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 rounded-2xl space-y-2">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">{item.q}</h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* دعوة للمشاركة بدون GitHub */}
      <section className="bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 rounded-3xl p-8 sm:p-10 text-center max-w-3xl mx-auto shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-36 h-36 bg-blue-500/10 dark:bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-3">
          Vous avez des cours ou des examens corrigés ?
        </h2>
        <p className="text-sm text-slate-500 dark:text-zinc-400 max-w-lg mx-auto leading-relaxed mb-6">
          Partagez-les en quelques secondes pour aider les étudiants de votre filière et enrichir la bibliothèque commune d&apos;UniShare.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
          <Link
            to={isLoggedIn ? '/profile' : '/auth'}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-blue-900 dark:bg-blue-600 text-white font-semibold hover:bg-blue-800 dark:hover:bg-blue-500 transition shadow-sm text-sm"
          >
            {isLoggedIn ? 'Accéder à mon espace' : 'Créer un compte étudiant'}
          </Link>
          <Link
            to="/"
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-slate-100 dark:bg-zinc-700 text-slate-800 dark:text-zinc-100 font-semibold hover:bg-slate-200 dark:hover:bg-zinc-600 transition text-sm border border-slate-200 dark:border-zinc-600"
          >
            Rechercher un module
          </Link>
        </div>
      </section>
    </div>
  );
}
