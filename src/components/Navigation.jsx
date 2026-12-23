import { useEffect, useState } from 'react';
import { Link, matchPath, useLocation } from 'react-router-dom';
import {
  getSemesterById,
  getSemestersForCycle,
  getSpecializationById,
  getSubjectById,
  resourceCategoryLabels,
} from '../data/mockData';
import { getFilieres, getSemesterSubjects } from '../lib/supabaseService';

const routePattern = '/specializations/:specId/semesters/:semesterId/subjects/:subjectId/resources/:category/:resourceId';
const subjectPattern = '/specializations/:specId/semesters/:semesterId/subjects/:subjectId';
const semesterPattern = '/specializations/:specId/semesters/:semesterId';
const specPattern = '/specializations/:specId';

function getRouteParams(pathname) {
  return (
    matchPath(routePattern, pathname)?.params ||
    matchPath(subjectPattern, pathname)?.params ||
    matchPath(semesterPattern, pathname)?.params ||
    matchPath(specPattern, pathname)?.params ||
    {}
  );
}

export default function Navigation() {
  const location = useLocation();
  const cycleId = new URLSearchParams(location.search).get('cycle') || 'deust';
  const { specId, semesterId, subjectId, category, resourceId } = getRouteParams(location.pathname);

  const [specName, setSpecName] = useState(null);
  const [subjectName, setSubjectName] = useState(null);

  useEffect(() => {
    let active = true;
    setSpecName(null);
    setSubjectName(null);

    if (!specId) return () => { active = false; };

    const loadNames = async () => {
      try {
        const filieres = await getFilieres(cycleId);
        const matchedSpec = filieres.find((f) => f.id === specId);
        if (active && matchedSpec) setSpecName(matchedSpec.name);

        if (semesterId && subjectId) {
          const subjects = await getSemesterSubjects(cycleId, specId, semesterId);
          const matchedSub = subjects.find((s) => s.id === subjectId);
          if (active && matchedSub) setSubjectName(matchedSub.name);
        }
      } catch (err) {
        console.error('Error loading breadcrumb labels:', err);
      }
    };

    loadNames();
    return () => {
      active = false;
    };
  }, [cycleId, specId, semesterId, subjectId]);

  if (location.pathname === '/') return null;

  const fallbackSpec = specId ? getSpecializationById(specId) : null;
  const resolvedSpecName = specName || fallbackSpec?.name;
  const semester = semesterId
    ? (getSemestersForCycle(cycleId).find((item) => item.id === semesterId) || getSemesterById(semesterId))
    : null;
  const fallbackSubject = specId && semesterId && subjectId ? getSubjectById(specId, semesterId, subjectId) : null;
  const resolvedSubjectName = subjectName || fallbackSubject?.name;

  const paths = [
    specId && resolvedSpecName && { label: resolvedSpecName, to: `/specializations/${specId}?cycle=${cycleId}` },
    specId && semester && { label: semester.name, to: `/specializations/${specId}/semesters/${semester.id}?cycle=${cycleId}` },
    specId && semester && subjectId && resolvedSubjectName && {
      label: resolvedSubjectName,
      to: `/specializations/${specId}/semesters/${semester.id}/subjects/${subjectId}?cycle=${cycleId}`,
    },
    resourceId && { label: resourceCategoryLabels[category] || 'Ressource', to: location.pathname },
  ].filter(Boolean);

  return (
    <nav className="flex items-center space-x-2 text-sm font-medium text-slate-500 dark:text-zinc-400 mb-6 overflow-x-auto whitespace-nowrap py-1">
      <Link to="/" className="hover:text-blue-900 dark:hover:text-blue-400 transition">
        Accueil
      </Link>
      {paths.map((path, idx) => {
        const isCurrent = idx === paths.length - 1;

        return (
          <div key={path.to} className="flex items-center space-x-2">
            <span>/</span>
            {isCurrent ? (
              <span className="text-slate-900 dark:text-white font-semibold">{path.label}</span>
            ) : (
              <Link to={path.to} className="hover:text-blue-900 dark:hover:text-blue-400 transition">
                {path.label}
              </Link>
            )}
          </div>
        );
      })}
    </nav>
  );
}
