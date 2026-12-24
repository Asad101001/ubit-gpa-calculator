# Database Schema & Security

Backed by Supabase PostgreSQL 15 with strict Row-Level Security (RLS).

## Tables

| Table | Purpose | Key Columns |
| --- | --- | --- |
| `public.profiles` | Authenticated student accounts | `id` (PK, FK `auth.users`), `email`, `full_name`, `seat_no` (UNIQUE), `is_admin`, `is_verified`, `show_results_publicly`, `created_at`, `updated_at` |
| `public.student_results` | Batch marks (`Sem 1–4`) | `seat_no` (PK), `name`, `cs351`–`cs362`, `cs451`–`cs462`, `is_hidden` |
| `public.leaderboard` | Public GPA standings | `id` (PK), `seat_no`, `name`, `cgpa`, `gpa1`, `gpa2`, `gpa3`, `gpa4`, `created_at` |
| `public.mark_audit_log` | Immutable audit trail of mark edits | `id`, `seat_no`, `actor_id`, `changed_fields`, `created_at` |

## Views

- **`public.public_profile_visibility`**: Exposes only 2 non-PII columns (`seat_no`, `show_results_publicly`) so public lookups never access `profiles.email` or `full_name`.

## Triggers & Helper Functions

- **`public.is_admin()`**: Safely checks `profiles.is_admin` while bypassing RLS recursion.
- **`guard_profile()` (`BEFORE INSERT / UPDATE` on `profiles`)**: Prevents users from self-assigning `is_admin`, `is_verified`, or overwriting an existing `seat_no`.
- **`set_profiles_updated_at` (`BEFORE UPDATE` on `profiles`)**: Automatically maintains `profiles.updated_at` for admin observability.

## RLS Policy Summary

- **`profiles`**: Users read/update only their own row (guarded by `guard_profile`); admins can read all profiles for observability.
- **`student_results`**: No anonymous direct read access; public reads go through `/api/results` which strips hidden marks server-side.
- **`leaderboard`**: Public `SELECT` only (`"Public can read leaderboard"`); writes go exclusively through `/api/submit` with JWT authentication. `ip_address` column has been removed.
- **`mark_audit_log`**: Admin-only `SELECT` via `public.is_admin()`.

## Migration Order (`supabase/`)

1. `schema.sql`
2. `privacy-migration.sql`
3. `migrate-sem3.sql`
4. `migrate-sem4.sql`
5. `security-hardening.sql`
6. `admin-observability.sql`

## Maintenance Scripts

- `scripts/dump-db.cjs` (`npm run db:dump`): Uses `SUPABASE_SERVICE_ROLE_KEY` to export a masked snapshot to `public/fallback-results.json`, stripping hidden students' marks and normalizing unannounced Sem 3/4 fields.
