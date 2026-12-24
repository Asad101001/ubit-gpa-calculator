# API Documentation

All backend endpoints run as Vercel Edge Serverless Functions inside `api/`.

## `GET /api/results`
Returns the Section A roster results (Semesters 1–4).
- **Server-side privacy masking:** If a student's `profiles.show_results_publicly` is `false` (or `student_results.is_hidden` is `true`), all subject marks (`cs351`–`cs462`) are replaced with `null` on the server unless the caller sends a valid `Authorization: Bearer <token>` belonging to that student's `seat_no` or an admin.
- **Caching:** `public, s-maxage=60, stale-while-revalidate=300` for anonymous requests; `private, no-store` (`Vary: Authorization`) for authenticated owner/admin requests.

## `GET /api/leaderboard`
Returns public leaderboard rankings ordered by `cgpa DESC NULLS LAST`.
- **Columns returned:** `id, name, cgpa, gpa1, gpa2, gpa3, gpa4, seat_no, created_at`.
- Never selects or returns `ip_address`.

## `POST /api/submit`
Submits or updates the authenticated user's leaderboard entry.
- **Auth required:** Returns `401` without a valid Supabase JWT.
- **Server-side CGPA computation:** Ignores client-supplied `cgpa`/`gpa*` values and computes `cgpa`, `gpa1`, `gpa2`, `gpa3`, and `gpa4` directly from `student_results` using the UBIT 4.0 grading scale.
- **Conflict key:** Upserts strictly by `seat_no` (from the caller's profile). Never stores `ip_address`.

## `POST /api/update-marks`
Updates one or more subject marks (Semesters 1–4) for a student.
- **Auth required:** Returns `401` without a valid JWT.
- **Authorization:** Requires `is_admin = true`, OR matching `seat_no` with `is_verified = true` (`403` otherwise).
- **Audit logging:** Best-effort writes every mark change (`actor_id`, `actor_email`, `is_admin_action`, `target_seat_no`, `changes`) to `public.mark_audit_log`.

## `POST /api/update-visibility`
Updates the authenticated user's `profiles.show_results_publicly` boolean and syncs `student_results.is_hidden` using `SUPABASE_SERVICE_ROLE_KEY`.

## `POST /api/admin-delete-user`
Deletes a target user from both `auth.users` and `public.profiles`.
- **Auth required:** Strictly requires `is_admin = true` verified via `SUPABASE_SERVICE_ROLE_KEY`. Prevents self-deletion.
