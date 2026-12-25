<div align="center">
  <h1>Database Schema &amp; Security</h1>
  <p>
    <img src="https://img.shields.io/badge/PostgreSQL-15-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL 15" />
    <img src="https://img.shields.io/badge/RLS-Enforced-801618?style=for-the-badge&logo=supabase&logoColor=white" alt="RLS Enforced" />
    <img src="https://img.shields.io/badge/Migrations-01_--_07-000000?style=for-the-badge&logo=databricks&logoColor=E6B400" alt="7 Migrations" />
  </p>
</div>

---

## Entity-Relationship Diagram

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "id (FK)"
  PROFILES ||--o| STUDENT_RESULTS : "seat_no"
  STUDENT_RESULTS ||--o| LEADERBOARD : "seat_no (public)"
  STUDENT_RESULTS ||--o{ MARK_AUDIT_LOG : "seat_no (admin)"

  PROFILES {
    uuid id PK
    text email
    text full_name
    text seat_no UK
    boolean is_admin
    boolean is_verified
    boolean show_results_publicly
    timestamptz created_at
    timestamptz updated_at
  }

  STUDENT_RESULTS {
    text seat_no PK
    text name
    int cs351_to_cs362 "Sem 1-2"
    int cs451_to_cs461 "Sem 3"
    int cs452_to_cs462 "Sem 4"
    boolean is_hidden
  }

  LEADERBOARD {
    uuid id PK
    text seat_no UK
    text name
    numeric cgpa
    numeric gpa1
    numeric gpa2
    numeric gpa3
    numeric gpa4
    timestamptz created_at
  }

  MARK_AUDIT_LOG {
    uuid id PK
    text seat_no
    uuid actor_id
    jsonb changed_fields
    timestamptz created_at
  }
```

## Views, Triggers & Helper Functions

| Object | Type | Purpose |
| :--- | :---: | :--- |
| `public.public_profile_visibility` | View | Exposes only `seat_no` and `show_results_publicly` (no PII) |
| `public.is_admin()` | Function | Safely checks `profiles.is_admin` without RLS recursion |
| `guard_profile()` | Trigger | Blocks self-promotion to `is_admin` / `is_verified` and seat swapping |
| `set_profiles_updated_at` | Trigger | Auto-updates `profiles.updated_at` for admin observability |

## RLS Policy Matrix

| Table | Anon (`SELECT`) | Authenticated Owner | Admin (`is_admin()`) | Direct Client Writes |
| :--- | :---: | :---: | :---: | :---: |
| `profiles` | Blocked | Own row | All rows | Own row only (`guard_profile`) |
| `student_results` | Blocked (use `/api/results`) | Own row if `is_verified = true` | All rows | Blocked (use `/api/update-marks`) |
| `leaderboard` | Allowed (`Public can read leaderboard`) | Allowed | Allowed | Blocked (use `/api/submit`) |
| `mark_audit_log` | Blocked | Blocked | Read-only | Service key only |

## Migration Order (`supabase/`)

1. `supabase/schema.sql` — Base tables (`profiles`, `student_results`, `leaderboard`).
2. `supabase/privacy-migration.sql` — Privacy visibility columns.
3. `supabase/migrate-sem3.sql` — Semester 3 columns (`cs451`–`cs461`).
4. `supabase/migrate-sem4.sql` — Semester 4 columns (`cs452`–`cs462`).
5. `supabase/security-hardening.sql` — `is_admin()`, `guard_profile()`, `public_profile_visibility`, `mark_audit_log`, locked RLS.
6. `supabase/admin-observability.sql` — `profiles.updated_at`, trigger, admin-only audit read policy.
7. `supabase/security-hardening-v2.sql` — Ensures `leaderboard.gpa3`/`gpa4`, requires `p.is_verified = true` on owner `student_results` reads, drops direct client write policies, ensures public leaderboard read policy.

## Maintenance Scripts

- `scripts/dump-db.cjs` (`npm run db:dump`): Uses `SUPABASE_SERVICE_ROLE_KEY` to export a masked snapshot to `public/fallback-results.json`.
