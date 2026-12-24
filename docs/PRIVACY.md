# Privacy & Security Model

This is an **unofficial student-built** portal for BSCS Batch 2024–28 at UBIT, University of Karachi.

## How Privacy Is Enforced
- **Server-side masking:** `/api/results` checks `profiles.show_results_publicly` (authoritative) and `student_results.is_hidden`, and replaces all subject marks with `null` before sending the JSON response for hidden students. Only the verified owner or an admin sending a valid JWT receives unmasked marks, with `Cache-Control: private, no-store`.
- **Database RLS:** World-readable `USING (true)` and world-writable `public` policies on `profiles`, `student_results`, and `leaderboard` are dropped. Users can read only their own profile and `student_results` row; admins can read all rows and `mark_audit_log`.
- **Privilege escalation guard:** The `guard_profile()` trigger prevents non-admin users from setting `is_admin`, `is_verified`, or swapping an already-claimed `seat_no`.
- **Zero IP logging:** The `leaderboard.ip_address` column has been dropped, and `/api/submit` never records IP addresses.
- **Static backup note:** `scripts/dump-db.cjs` (`npm run db:dump`) now masks hidden students' marks when generating `public/fallback-results.json`. Run it with `SUPABASE_SERVICE_ROLE_KEY` in a local gitignored `.env` if updating the snapshot.
