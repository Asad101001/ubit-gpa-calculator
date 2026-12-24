# Serverless API Reference

All endpoints live under `api/` and are deployed as Vercel Serverless Functions backed by Supabase.

## Endpoint Summary

| Endpoint | Method | Auth | Purpose |
| --- | --- | --- | --- |
| `/api/results` | `GET` | Optional Bearer JWT | Returns class results (`Sem 1–4`). Strips hidden students' marks to `null` for unauthorized callers. |
| `/api/leaderboard` | `GET` | Public | Returns public leaderboard (`name`, `seat_no`, `cgpa`, `gpa1`–`gpa4`, `created_at`). Never returns `email` or `ip_address`. |
| `/api/submit` | `POST` | Required Bearer JWT | Server-computes CGPA and semester GPAs from `student_results` and upserts the caller's leaderboard row by `seat_no`. |
| `/api/update-marks` | `POST` | Required Bearer JWT | Updates marks for a verified owner (`is_verified = true`) or admin (`is_admin = true`) and records edits in `mark_audit_log`. |
| `/api/update-visibility` | `POST` | Required Bearer JWT | Updates `profiles.show_results_publicly` and syncs `student_results.is_hidden`. |

## Detailed Notes

### `GET /api/results`
- Reads `student_results` and `public_profile_visibility` using the server-side Supabase key.
- When `is_hidden` is `true` (or `show_results_publicly` is `false`), all course mark fields are overwritten with `null` unless the request includes a valid Bearer JWT belonging to that seat's owner or an admin (`is_admin = true`).
- Response headers: `Cache-Control: private, no-store` and `Vary: Authorization` so CDN caches never leak private scores.

### `GET /api/leaderboard`
- Explicit column projection excludes sensitive metadata (`ip_address`, `email`).
- Returns `gpa1`, `gpa2`, `gpa3`, and `gpa4` alongside `cgpa`.

### `POST /api/submit`
- Rejects unauthenticated requests (`401`).
- Recomputes `cgpa` and semester GPAs server-side from authoritative database marks rather than trusting client-supplied scores.
- Upserts by `seat_no` (prevents duplicate or spoofed entries).

### `POST /api/update-marks`
- Validates course keys against `VALID_DB_SUBJECTS` (`Sem 1–4`).
- Requires `is_verified = true` for non-admin owners.
- Best-effort writes before/after values and timestamp into `mark_audit_log`.

### `POST /api/update-visibility`
- Syncs both `profiles.show_results_publicly` and `student_results.is_hidden`.
- URI-encodes user IDs and sets CORS headers.
