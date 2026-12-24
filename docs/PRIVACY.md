# Privacy & Data Protection

## Core Principles

1. **Server-Side Mark Masking**: When a student sets `show_results_publicly = false` in their Profile, `student_results.is_hidden` is synced to `true` and `/api/results` strips every subject score to `null` before returning public responses.
2. **No Public PII Exposure**:
   - `profiles` is not world-readable; public visibility checks use the 2-column `public_profile_visibility` view (`seat_no`, `show_results_publicly`).
   - `email` addresses are never returned by public API endpoints.
   - `leaderboard.ip_address` has been dropped from the schema and excluded from `/api/leaderboard`.
3. **Cache Safety**: `/api/results` sets `Cache-Control: private, no-store` and `Vary: Authorization` so authenticated owner/admin views cannot leak into shared caches.
4. **Client-Side PDFs & Drafts**:
   - Calculator drafts stay in your browser's `localStorage`.
   - PDF transcripts are generated locally inside the browser via `jsPDF`—preview marks are not uploaded to a server just to generate a PDF.
5. **Accountability**: Mark edits are recorded in `mark_audit_log` (readable only by admins) to deter unauthorized changes or tampering.
6. **Masked Fallback Snapshots**: `scripts/dump-db.cjs` strips hidden students' marks before writing `public/fallback-results.json`.

## Reporting Privacy Concerns

If you notice an error or want a record updated, sign in and toggle your visibility directly in **Profile**, or use the **Report a missing or wrong mark** button on your result card.
