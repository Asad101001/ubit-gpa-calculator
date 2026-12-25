<div align="center">
  <h1>Serverless API Reference</h1>
  <p>
    <img src="https://img.shields.io/badge/Endpoints-6_Handlers-801618?style=for-the-badge&logo=vercel&logoColor=white" alt="6 Handlers" />
    <img src="https://img.shields.io/badge/Auth-Bearer_JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=E6B400" alt="Bearer JWT" />
    <img src="https://img.shields.io/badge/Masking-Fail--Closed-16a34a?style=for-the-badge&logo=shield&logoColor=white" alt="Fail-Closed" />
  </p>
</div>

---

## Endpoint Matrix

| Endpoint | Method | Auth | Cache-Control | Purpose |
| :--- | :---: | :---: | :--- | :--- |
| `/api/results` | `GET` | Optional JWT | Anon: `s-maxage=30, stale-while-revalidate=60` / Auth: `private, no-store` | Class results (`Sem 1–4`) with server-side hidden-mark masking |
| `/api/leaderboard` | `GET` | Public | CDN edge cache | Public standings (`name`, `seat_no`, `cgpa`, `gpa1`–`gpa4`, `created_at`) |
| `/api/submit` | `POST` | JWT (`is_verified` or `is_admin`) | `no-store` | Server-computes CGPA/SGPA from DB and upserts by `seat_no` |
| `/api/update-marks` | `POST` | JWT (`is_verified` or `is_admin`) | `no-store` | Updates marks for validated keys and logs edits to `mark_audit_log` |
| `/api/update-visibility` | `POST` | JWT | `no-store` | Syncs `show_results_publicly` / `is_hidden`; deletes LB row when hiding |
| `/api/admin-delete-user` | `POST` | JWT (`is_admin`) | `no-store` | Admin-only user deletion via Supabase Admin Auth API |

## Request & Privacy Masking Flow (`GET /api/results`)

```mermaid
sequenceDiagram
  autonumber
  participant C as Client Browser
  participant R as GET /api/results
  participant DB as Supabase (Service Key)

  C->>R: GET /api/results (optional Bearer JWT)
  R->>DB: Fetch student_results + profiles visibility
  alt profiles visibility read fails
    R-->>C: HTTP 500 (fail closed — never leak stale marks)
  else read succeeds
    opt Bearer JWT present
      R->>DB: Verify JWT + read is_verified & is_admin
    end
    R->>R: For each hidden row:<br/>unmask only if is_admin OR (seat matches AND is_verified)
    R-->>C: JSON (Vary: Authorization, strict Cache-Control)
  end
```

## Endpoint Details

### `GET /api/results`
- Fails closed with HTTP `500` if reading `profiles` visibility fails.
- Hidden rows (`show_results_publicly === false` or `is_hidden === true`) have all subject scores replaced with `null` unless the caller is an admin or the **verified** (`is_verified = true`) owner of that seat.
- Authenticated responses always send `Cache-Control: private, no-store` and `Vary: Authorization`.
- Anonymous responses use a tightened `s-maxage=30, stale-while-revalidate=60` cache window.

### `GET /api/leaderboard`
- Uses `SUPABASE_SERVICE_ROLE_KEY` server-side so strict RLS never returns an empty array (logs a warning if falling back to the anon key).
- Explicit column projection excludes `email` and `ip_address`.

### `POST /api/submit`
- Rejects unauthenticated requests (`401`) and unverified non-admin accounts (`403`).
- Recomputes `cgpa` and `gpa1`–`gpa4` server-side from authoritative `student_results` rows, ignoring any client-supplied score.
- Upserts via `on_conflict=seat_no`.

### `POST /api/update-marks`
- Strictly used by `ProfilePage.tsx` (no direct client Supabase updates).
- Validates course keys against `VALID_DB_SUBJECTS` and bounds marks `0–100`.
- Requires `is_verified = true` for non-admin owners and records changes in `mark_audit_log`.

### `POST /api/update-visibility`
- Updates `profiles.show_results_publicly` and synchronizes `student_results.is_hidden`.
- Automatically removes the seat's row from `leaderboard` when `show_results_publicly` is set to `false`.

### `POST /api/admin-delete-user`
- Verifies caller is authenticated and has `is_admin = true` before invoking Supabase Admin Auth deletion.
