import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlatformOverviewIllustration,
  WorkflowIllustration,
  WhatsAppBotIllustration,
} from '../components/AboutIllustrations';
import { getFilieres, getAllSubjects, getSearchableApprovedResources, getActiveProfile } from '../lib/supabaseService';
import { getFilieres as getLocalFilieres, getUploadedResources } from '../data/mockData';
import { isSupabaseConfigured } from '../lib/supabase';

// Optional dedicated WhatsApp Bot number (digits only, e.g. 2126XXXXXXXX) configured in Vercel env
const WHATSAPP_BOT_NUMBER = (import.meta.env.VITE_WHATSAPP_BOT_NUMBER || '').replace(/\D/g, '');

const faqs = [
  {
    q: 'Dois-je créer un compte pour consulter ou télécharger les cours ?',
    a: 'Non ! La consultation, la recherche, l’aperçu intégré et le téléchargement de toutes les ressources validées sont 100 % libres et gratuits, sans compte.',
  },
  {
    q: 'Quand ai-je besoin d’un compte étudiant ?',
    a: 'Un compte est uniquement nécessaire si vous souhaitez partager un cours, un TD, un examen, enregistrer des favoris ou participer au forum d’un module.',
  },
  {
    q: 'Je n’ai que l’offre *6 (WhatsApp), puis-je recevoir les cours ?',
    a: 'Oui ! Grâce à UniShare Bot sur WhatsApp, vous pouvez envoyer le nom d’un module (ex : « analyse 1 » ou « td 3 mecanique ») et recevoir directement les fichiers PDF dans votre conversation WhatsApp, sans avoir besoin d’ouvrir un navigateur ou Google Drive.',
  },
  {
    q: 'Comment télécharger plusieurs TD ou examens en une fois sur le Bot WhatsApp ?',
    a: 'Lorsque le bot vous affiche une liste de fichiers, vous pouvez cliquer sur « Télécharger tout » ou répondre avec plusieurs numéros d’un coup (ex : « 1 2 3 », « 1-4 » ou « الكل ») pour recevoir jusqu’à 6 PDFs à la suite.',
  },
  {
    q: 'Pourquoi certains documents affichent un badge « Via ... » ?',
    a: 'Les modules du tronc commun (comme Analyse 1, Algèbre 1 ou Statistiques) sont partagés automatiquement entre les filières qui suivent le même programme. Le badge indique simplement la filière d’origine du document.',
  },
  {
    q: 'Pourquoi mon fichier n’apparaît-il pas immédiatement après l’envoi ?',
    a: 'Chaque ressource proposée par un étudiant passe par une vérification rapide (anti-doublon automatique + validation par un modérateur) afin de garder une bibliothèque propre et fiable.',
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

  const whatsappDirectUrl = WHATSAPP_BOT_NUMBER
    ? `https://wa.me/${WHATSAPP_BOT_NUMBER}?text=salam`
    : null;

  return (
    <div className="max-w-5xl mx-auto space-y-16 py-6 animate-fade-in">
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
            UniShare est une plateforme étudiante collaborative dédiée aux cycles <strong>DEUST</strong>, <strong>Licence (LST)</strong> et <strong>Master (MST)</strong> de la FST Tanger. Elle centralise les cours, TD, examens corrigés et vidéos dans une interface légère, rapide et accessible même sur mobile.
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
            title: 'Accès Direct & Tronc Commun',
            description: 'Retrouvez vos cours, TD et examens en quelques clics. Les modules partagés du tronc commun se synchronisent automatiquement entre les filières.',
            icon: (
              <svg className="w-6 h-6 text-blue-900 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            ),
          },
          {
            title: 'Entraide Étudiante',
            description: 'Une plateforme construite par les étudiants, pour les étudiants. Votez pour les meilleurs résumés, sauvegardez vos favoris et discutez dans le forum de chaque module.',
            icon: (
              <svg className="w-6 h-6 text-indigo-900 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283-.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            ),
          },
          {
            title: 'Contenu Vérifié & Sans Doublons',
            description: 'Chaque document est vérifié automatiquement contre les doublons puis validé par un modérateur avant sa mise en ligne et son archivage sécurisé.',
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

      {/* قسم خاص ببوت واتساب UniShare Bot (قبل Notre Philosophie) */}
      <section
        id="whatsapp-bot"
        className="relative overflow-hidden rounded-3xl border border-emerald-200/80 dark:border-emerald-900/60 bg-gradient-to-br from-emerald-50/80 via-white to-blue-50/50 dark:from-emerald-950/25 dark:via-zinc-800/95 dark:to-zinc-900 p-6 sm:p-10 shadow-sm"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100/90 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Nouveau • Compatible offre *6 (WhatsApp)</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight">
              Pas de Wi-Fi ? Recevez vos PDFs directement avec{' '}
              <span className="text-emerald-700 dark:text-emerald-400">UniShare Bot</span> sur WhatsApp.
            </h2>

            <p className="text-sm sm:text-base text-slate-600 dark:text-zinc-300 leading-relaxed">
              Pensé spécialement pour les étudiants qui utilisent uniquement une recharge réseaux sociaux (<strong>*6</strong>) : discutez avec notre bot automatique 24h/24 et recevez vos cours, TD et examens corrigés en pièce jointe PDF directement dans WhatsApp.
            </p>

            {/* 3 étapes d'utilisation du Bot */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {[
                {
                  num: '1',
                  title: 'Envoyez le module',
                  desc: 'Ex : « mecanique », « analyse 1 » ou « td 3 ».',
                },
                {
                  num: '2',
                  title: 'Choisissez le type',
                  desc: 'Cliquez sur Cours, TD ou Examen (ou tapez « 1 2 3 » / « الكل »).',
                },
                {
                  num: '3',
                  title: 'Recevez le PDF',
                  desc: 'Le document arrive directement dans la discussion, prêt à réviser.',
                },
              ].map((step) => (
                <div
                  key={step.num}
                  className="p-3.5 rounded-2xl bg-white/90 dark:bg-zinc-900/70 border border-slate-200/80 dark:border-zinc-700/70 space-y-1"
                >
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-600 text-white text-xs font-extrabold">
                    {step.num}
                  </span>
                  <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white pt-1">
                    {step.title}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>

            {/* CTA dynamique : actif dès que VITE_WHATSAPP_BOT_NUMBER est renseigné */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              {whatsappDirectUrl ? (
                <a
                  href={whatsappDirectUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition shadow-sm"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M20.52 3.48A11.82 11.82 0 0012.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.14 1.6 5.95L0 24l6.33-1.66a11.86 11.86 0 005.73 1.46h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42zM12.07 21.8h-.01a9.9 9.9 0 01-5.05-1.38l-.36-.21-3.76.98 1-3.66-.23-.38a9.87 9.87 0 01-1.52-5.25c0-5.46 4.44-9.9 9.92-9.9 2.65 0 5.14 1.03 7.01 2.9a9.85 9.85 0 012.9 7.01c0 5.46-4.45 9.89-9.9 9.89zm5.43-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35z" />
                  </svg>
                  Ouvrir UniShare Bot sur WhatsApp
                </a>
              ) : (
                <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm font-semibold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Numéro officiel WhatsApp en cours d&apos;activation — bientôt accessible ici en 1 clic !</span>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <WhatsAppBotIllustration />
          </div>
        </div>
      </section>

      {/* الإحصائيات الحقيقية والفلسفة */}
      <section className="bg-slate-900 dark:bg-zinc-950 text-white rounded-3xl p-8 sm:p-12 relative overflow-hidden shadow-xl">
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-5">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Notre Philosophie</h2>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Nous pensons que la réussite universitaire est plus belle lorsqu’elle est partagée. En supprimant les groupes dispersés, les fichiers perdus et même la barrière de la connexion grâce au Bot WhatsApp (*6), UniShare permet à chaque étudiant de se concentrer sur l’essentiel : comprendre et réussir.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {['100 % Gratuit', 'Sans publicité', 'Compatible *6 via Bot', 'Tronc commun unifié', 'Validation humaine'].map((val) => (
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
          <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">
            Tout savoir sur le site, le partage de fichiers et UniShare Bot sur WhatsApp.
          </p>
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
