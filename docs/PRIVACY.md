<div align="center">
  <h1>Privacy &amp; Data Protection</h1>
  <p>
    <img src="https://img.shields.io/badge/Masking-Server--Side-801618?style=for-the-badge&logo=shield&logoColor=white" alt="Server-Side Masking" />
    <img src="https://img.shields.io/badge/PII-Minimized-000000?style=for-the-badge&logo=databricks&logoColor=E6B400" alt="PII Minimized" />
    <img src="https://img.shields.io/badge/PDFs-100%25_Client--Side-16a34a?style=for-the-badge&logo=adobeacrobatreader&logoColor=white" alt="Client-Side PDFs" />
  </p>
</div>

---

## Defense-in-Depth Flow

```mermaid
flowchart TD
  Toggle["Student Toggles Private<br/>in Profile"] --> API["POST /api/update-visibility"]
  API --> Sync["profiles.show_results_publicly = false<br/>student_results.is_hidden = true"]
  API --> DropLB["DELETE from leaderboard<br/>by seat_no"]
  Sync --> Public["Anonymous / Unverified Request<br/>to GET /api/results"]
  Public --> Strip["All subject marks stripped to null"]
  Sync --> Owner["Verified Owner or Admin Request<br/>(is_verified = true / is_admin = true)"]
  Owner --> PrivateCache["Unmasked + Cache-Control: private, no-store"]

  classDef warn fill:#E6B400,stroke:#000,stroke-width:2px,color:#000
  classDef safe fill:#16a34a,stroke:#000,stroke-width:2px,color:#fff
  classDef dark fill:#111827,stroke:#000,stroke-width:2px,color:#fff
  class Toggle,API warn
  class Strip,DropLB,PrivateCache safe
  class Sync,Public,Owner dark
```

## Safeguards Implemented

1. **Server-Side Mark Masking**: When `show_results_publicly = false`, `/api/results` strips every subject score to `null` for unauthorized callers and fails closed (`500`) if visibility lookup fails.
2. **Verified Owner Gate**: Both `/api/results` and PostgreSQL RLS require `is_verified = true` before exposing hidden marks to an account claiming a seat.
3. **Leaderboard Removal on Hide**: Switching visibility to private automatically deletes that seat's row from `leaderboard`.
4. **No Public PII Exposure**: `email` and `ip_address` are never returned by public endpoints; `public_profile_visibility` exposes only `seat_no` and `show_results_publicly`.
5. **Cache Safety**: Authenticated responses return `Cache-Control: private, no-store` and `Vary: Authorization`.
6. **Client-Side PDFs & Drafts**: Calculator drafts stay in `localStorage`, and PDF transcripts are rendered locally via `jsPDF`.
7. **Crawler Blocking**: `public/robots.txt` disallows `/results/` and `/fallback-results.json`, and `vercel.json` sends `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet` headers for those paths.
8. **Audit Trail**: Mark updates are logged to `mark_audit_log` (admin-only read).

## Known Residual Risk (Static Files)

> Search-engine directives (`robots.txt` and `X-Robots-Tag`) prevent indexing, **not** direct downloads. Files kept in `public/results/`, `Results/`, and `public/fallback-results.json` inside a public GitHub repository or Vercel `public/` folder remain accessible to anyone who knows their direct URL. To eliminate this exposure while retaining copies, move them to a private repository or private Supabase Storage bucket.

## Reporting Concerns

Sign in and toggle visibility directly from **Profile**, or use the **Report a missing or wrong mark** action inside your result card.
