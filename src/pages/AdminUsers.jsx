import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrentUser, logoutUser, getUsers, updateUserRole } from '../data/mockData';
import { getActiveProfile, signOutUser, getAllProfiles, updateProfileRole, notifyAuthChanged } from '../lib/supabaseService';
import { isSupabaseConfigured } from '../lib/supabase';

// Clean 3-tier role hierarchy: student -> moderator -> admin
const roleLabels = {
  student: 'Étudiant',
  moderator: 'Modérateur',
  admin: 'Administrateur',
};

export default function AdminUsers() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(() => getCurrentUser());
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [search, setSearch] = useState('');

  const loadUsers = async () => {
    setLoading(true);
    try {
      if (isSupabaseConfigured) {
        const profiles = await getAllProfiles();
        setUsers(profiles);
      } else {
        setUsers(getUsers());
      }
    } catch (err) {
      console.error('Error loading users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      const user = isSupabaseConfigured ? await getActiveProfile() : getCurrentUser();
      setCurrentUser(user);

      if (!user || user.role !== 'admin') {
        navigate('/');
        return;
      }
      await loadUsers();
    };
    init();
  }, [navigate]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.username?.toLowerCase().includes(q) ||
        u.specialization?.toLowerCase().includes(q) ||
        u.role?.toLowerCase().includes(q)
    );
  }, [users, search]);

  const handleRoleChange = async (userIdOrUsername, newRole) => {
    try {
      if (isSupabaseConfigured) {
        setUpdating(userIdOrUsername);
        await updateProfileRole(userIdOrUsername, newRole);
        await loadUsers();
      } else {
        updateUserRole(userIdOrUsername, newRole);
        setUsers(getUsers());
      }
    } catch (err) {
      console.error('Error updating role:', err);
      alert(`Erreur lors du changement de rôle: ${err.message}`);
    } finally {
      setUpdating(null);
    }
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured) {
      await signOutUser();
    } else {
      logoutUser();
      notifyAuthChanged();
    }
    navigate('/');
  };

  const renderRoleSelect = (user) => {
    const key = isSupabaseConfigured ? user.id : user.username;
    const isUpdating = updating === key;
    return (
      <div className="flex items-center gap-2">
        <select
          value={user.role}
          onChange={(e) => handleRoleChange(key, e.target.value)}
          disabled={isUpdating || (isSupabaseConfigured && user.id === currentUser?.id)}
          className="rounded-lg border border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-700 text-slate-800 dark:text-zinc-200 px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <option value="student">{roleLabels.student}</option>
          <option value="moderator">{roleLabels.moderator}</option>
          <option value="admin">{roleLabels.admin}</option>
        </select>
        {isUpdating && <span className="text-xs text-blue-500">...</span>}
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 py-4 px-2 sm:px-4">
      {/* Header */}
      <section className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-2xl p-5 sm:p-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Gestion des comptes
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Hiérarchie : Étudiant &rarr; Modérateur (validation des fichiers &amp; forum) &rarr; Administrateur.
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="px-4 py-2 rounded-xl bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 font-semibold hover:bg-red-100 dark:hover:bg-red-950/40 transition text-sm cursor-pointer"
        >
          Se déconnecter
        </button>
      </section>

      {/* Search filter */}
      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Rechercher un utilisateur par nom, filière ou rôle..."
        className="w-full px-4 py-2.5 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-900 dark:focus:ring-blue-600"
      />

      {/* Mobile cards */}
      <div className="space-y-3 sm:hidden">
        {loading ? (
          <div className="text-center py-8 text-slate-400">Chargement des utilisateurs...</div>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center py-8 text-slate-400">Aucun utilisateur trouvé.</div>
        ) : (
          filteredUsers.map((user) => {
            const key = isSupabaseConfigured ? user.id : user.username;
            return (
              <div key={key} className="p-4 bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-2xl flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">{user.username}</p>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">{user.specialization} • {user.level}</p>
                </div>
                {renderRoleSelect(user)}
              </div>
            );
          })
        )}
      </div>

      {/* Desktop table */}
      <div className="hidden sm:block overflow-x-auto rounded-2xl border border-slate-200 dark:border-zinc-700/80 bg-white dark:bg-zinc-800 shadow-sm">
        {loading ? (
          <div className="text-center py-10 text-slate-400 dark:text-zinc-500">
            Chargement des utilisateurs...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center py-10 text-slate-400 dark:text-zinc-500">
            Aucun utilisateur trouvé.
          </div>
        ) : (
          <table className="w-full table-auto">
            <thead className="bg-slate-50 dark:bg-zinc-900/30">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500 dark:text-zinc-400">Nom d'utilisateur</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500 dark:text-zinc-400">Spécialité</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500 dark:text-zinc-400">Niveau</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500 dark:text-zinc-400">Rôle</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => {
                const key = isSupabaseConfigured ? user.id : user.username;
                return (
                  <tr key={key} className="border-t border-slate-200 dark:border-zinc-700/60">
                    <td className="px-4 py-3 text-sm text-slate-800 dark:text-zinc-200 font-medium">{user.username}</td>
                    <td className="px-4 py-3 text-sm text-slate-600 dark:text-zinc-400">{user.specialization}</td>
                    <td className="px-4 py-3 text-sm text-slate-600 dark:text-zinc-400">{user.level}</td>
                    <td className="px-4 py-3 text-sm">{renderRoleSelect(user)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
