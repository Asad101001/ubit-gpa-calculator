# Database Schema & Migrations

The database runs on Supabase (PostgreSQL) with strict Row-Level Security (RLS).

## Tables
- **`public.profiles`**: `id` (UUID PK -> `auth.users`), `email`, `full_name`, `seat_no` (UNIQUE FK -> `student_results.seat_no`), `is_admin`, `is_verified`, `show_results_publicly`, `created_at`, `updated_at`.
- **`public.student_results`**: `seat_no` (PK/UNIQUE), `name`, `is_hidden`, `updated_at`, plus subject mark columns for Semesters 1–4 (`cs351`–`cs362`, `cs451`–`cs462`, default `'Results Unannounced'`).
- **`public.leaderboard`**: `id` (UUID PK), `name`, `seat_no` (UNIQUE), `cgpa`, `gpa1`, `gpa2`, `gpa3`, `gpa4`, `created_at`. (`ip_address` column dropped.)
- **`public.mark_audit_log`**: `id` (UUID PK), `actor_id`, `actor_email`, `is_admin_action`, `target_seat_no`, `changes` (JSONB), `created_at`.

## Views
- **`public.public_profile_visibility`**: Exposes only `seat_no` and `show_results_publicly` for non-sensitive visibility lookups (no emails or names).

## Triggers & Security Functions
- **`public.is_admin()`**: `SECURITY DEFINER` helper checking `auth.uid()` against `profiles.is_admin = true`.
- **`public.guard_profile()`** (`BEFORE INSERT OR UPDATE ON profiles`): Forces `is_admin = false` and `is_verified = false` on non-admin inserts, locks `is_admin`/`is_verified` on updates, and prevents overwriting an existing `seat_no`.
- **`public.set_updated_at()`** (`BEFORE UPDATE ON profiles`): Automatically updates `profiles.updated_at = NOW()`.

## Migration Files (Run Order)
1. `supabase/schema.sql` — Base tables and Semester 1–4 columns.
2. `supabase/security-hardening.sql` — `guard_profile()` trigger, locked RLS policies, `public_profile_visibility` view, and `mark_audit_log`.
3. `supabase/admin-observability.sql` — `profiles.updated_at` column + auto-update trigger and admin-only audit log RLS.
