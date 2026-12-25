<div align="center">
  <h1>Security Policy</h1>
  <p>
    <img src="https://img.shields.io/badge/RLS-Enforced-801618?style=for-the-badge&logo=supabase&logoColor=white" alt="RLS Enforced" />
    <img src="https://img.shields.io/badge/Masking-Fail--Closed-16a34a?style=for-the-badge&logo=shield&logoColor=white" alt="Fail-Closed" />
  </p>
</div>

---

## Reporting a Vulnerability

If you find a security issue, privacy leak, or authorization bug, **do not open a public issue**. Please report it privately to the maintainer (`Asad101001` via GitHub) with:

- Affected endpoint, page, or SQL policy.
- Steps to reproduce (no destructive testing against live student accounts).
- Impact assessment.

## Security Architecture Highlights

- **Server-side privacy masking**: `GET /api/results` strips hidden students' marks to `null` and fails closed with HTTP `500` if visibility lookup fails.
- **Verified owner gate**: Reading own hidden marks, editing marks via `/api/update-marks`, and submitting to `/api/submit` all require `is_verified = true` (or `is_admin = true`).
- **Locked profiles**: `guard_profile()` prevents self-promotion to `is_admin` / `is_verified` and seat swapping.
- **Audit trail**: Mark edits are recorded in `public.mark_audit_log` (readable only by admins).

For full details, see [`docs/PRIVACY.md`](docs/PRIVACY.md) and [`docs/DATABASE.md`](docs/DATABASE.md).
