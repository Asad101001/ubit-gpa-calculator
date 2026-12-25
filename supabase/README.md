<div align="center">
  <h1>Supabase SQL Migrations</h1>
  <p>
    <img src="https://img.shields.io/badge/PostgreSQL-15-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL 15" />
    <img src="https://img.shields.io/badge/Files-8_SQL_Scripts-801618?style=for-the-badge&logo=supabase&logoColor=white" alt="8 SQL Scripts" />
  </p>
</div>

---

Run in order in the Supabase SQL Editor when provisioning a fresh project:

| Order | File | Purpose |
| :---: | :--- | :--- |
| 1 | `schema.sql` | Base tables (`profiles`, `student_results`, `leaderboard`) |
| 2 | `privacy-migration.sql` | Privacy visibility columns (`show_results_publicly`, `is_hidden`) |
| 3 | `migrate-sem3.sql` | Semester 3 columns (`cs451`–`cs461`) |
| 4 | `migrate-sem4.sql` | Semester 4 columns (`cs452`–`cs462`) |
| 5 | `security-migration.sql` | Earlier security migration (superseded by `security-hardening.sql`) |
| 6 | `security-hardening.sql` | `is_admin()`, `guard_profile()`, `public_profile_visibility`, `mark_audit_log`, locked RLS |
| 7 | `admin-observability.sql` | `profiles.updated_at` column, trigger, admin-only audit log read policy |
| 8 | `security-hardening-v2.sql` | `leaderboard.gpa3`/`gpa4`, `is_verified` owner read policy, drops direct client write policies |

See [`docs/DATABASE.md`](../docs/DATABASE.md) for the ER diagram and RLS matrix.
