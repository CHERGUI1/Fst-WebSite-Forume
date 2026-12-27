import { useEffect, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { getSemestersForCycle, getFilieres as getLocalFilieres } from '../data/mockData';
import { getFilieres } from '../lib/supabaseService';
import { FiliereIcon, getCycleTheme } from '../components/UiGraphics';

const cycleNames = {
  deust: 'DEUST',
  licence: 'Licence (LST)',
  master: 'Master (MST)',
};

function inferCycleFromSpecId(specId = '') {
  if (specId.startsWith('lst-')) return 'licence';
  if (specId.startsWith('mst-')) return 'master';
  return 'deust';
}

export default function Specialization() {
  const { specId } = useParams();
  const [searchParams] = useSearchParams();
  const [spec, setSpec] = useState(() => getLocalFilieres().find((item) => item.id === specId));
  const [loading, setLoading] = useState(true);
  const queryCycle = searchParams.get('cycle');
  const cycleId = queryCycle || spec?.cycleId || inferCycleFromSpecId(specId);
  const cycleTheme = getCycleTheme(cycleId);
  const semesters = getSemestersForCycle(cycleId);

  useEffect(() => {
    let active = true;
    const requestedCycle = queryCycle || null;
    getFilieres(requestedCycle)
      .then((items) => {
        if (!active) return;
        const found = items.find((item) => item.id === specId) || null;
        if (found || !requestedCycle) {
          setSpec(found);
          return;
        }
        return getFilieres().then((allItems) => {
          if (active) setSpec(allItems.find((item) => item.id === specId) || null);
        });
      })
      .catch((error) => console.error('Error loading filière:', error))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [specId, queryCycle]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-32 rounded-2xl bg-slate-200/70 dark:bg-zinc-800" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-slate-200/60 dark:bg-zinc-800" />
          ))}
        </div>
      </div>
    );
  }
  if (!spec) return <Navigate to="/" replace />;

  return (
    <div className="space-y-8 animate-fade-in">
      <div className={`relative overflow-hidden rounded-2xl border border-slate-200 dark:border-zinc-700/80 bg-gradient-to-br ${cycleTheme.bannerBg} p-6 sm:p-7`}>
        <div className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${cycleTheme.accentBar}`} />

        <div className="flex items-start gap-4">
          <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center flex-shrink-0 ${cycleTheme.iconBox}`}>
            <FiliereIcon id={spec.id} name={spec.name} className="w-6 h-6" />
          </div>
          <div>
            <span className={`text-xs uppercase font-bold tracking-wider ${cycleTheme.text}`}>
              {cycleNames[cycleId] || cycleId.toUpperCase()}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-0.5">
              {spec.name}
            </h1>
            {spec.description && (
              <p className="text-sm text-slate-500 dark:text-zinc-400 mt-2 max-w-2xl leading-relaxed">
                {spec.description}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
          Sélectionnez un semestre pour accéder aux modules
        </h2>

        <div className={`grid gap-4 ${
          semesters.length === 2
            ? 'grid-cols-1 sm:grid-cols-2 max-w-2xl'
            : 'grid-cols-2 sm:grid-cols-4'
        }`}>
          {semesters.map((sem) => (
            <Link
              key={sem.id}
              to={`/specializations/${spec.id}/semesters/${sem.id}?cycle=${cycleId}`}
              className={`relative overflow-hidden p-6 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700/80 rounded-2xl text-center ${cycleTheme.borderHover} hover:shadow-md hover:-translate-y-0.5 cursor-pointer transition-all group`}
            >
              <div className={`w-13 h-13 rounded-2xl flex items-center justify-center font-extrabold text-lg mx-auto transition shadow-xs ${cycleTheme.semBadge} ${cycleTheme.semBadgeHover}`}>
                {sem.id}
              </div>
              <h3 className="font-bold text-base mt-4 text-slate-900 dark:text-white transition">
                {sem.name}
              </h3>
              <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1">{sem.period}</p>
              <span className={`inline-block text-[11px] font-bold mt-3 opacity-80 group-hover:opacity-100 ${cycleTheme.text}`}>
                Voir les modules &rarr;
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
