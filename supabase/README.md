# Supabase setup

1. Create a Supabase project and open its SQL Editor.
2. Run `migrations/202611010001_initial_schema.sql`.
3. Run the newer migrations in `migrations/` in date order:
   - `202611020001_fix_profile_role_policy.sql` — removes the recursive profile policy that blocked role changes.
   - `202611030001_manage_filieres.sql` — creates the shared `filieres` table.
   - `202611040001_refresh_filiere_catalog.sql` — updates the FST cycle-specific filière catalog (DEUST / Licence / Master).
   - `202612230001_sync_subjects_and_fixes.sql` — creates the shared `subjects` table (83 default modules), moves `is_admin()` to the non-exposed `private` schema, fixes RLS performance/security lints, scopes `comments` by filière/semester, makes the signup trigger conflict-safe, and allows unlinked Storage cleanup.
   - `202612230002_allow_external_resource_links.sql` — allows external links (Google Drive, Mega, OneDrive) for courses, TDs, and exams.
   - `202612230003_moderator_role_and_self_profile.sql` — establishes the `student -> moderator -> admin` role hierarchy, enables safe student self-update of specialization/level, and grants moderators review/comment-moderation RLS permissions.
   - `202612230004_likes_bookmarks_views.sql` — adds `likes_count` & `views_count` on `resources`, `resource_likes` with automatic count trigger, `resource_bookmarks`, and `increment_resource_views` RPC.
4. Create the first account using the app, then promote it to admin from the SQL Editor:

```sql
update public.profiles
set role = 'admin'
where username = 'YOUR_USERNAME';
```

5. Copy the project URL and the publishable/anon key into a local `.env` file using `.env.example` as a guide. Never put a `service_role` key in the browser app or commit `.env`.
