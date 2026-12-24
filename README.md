<div align="center">
  <h1>UBIT GPA Calculator &amp; Results Hub (Batch '28)</h1>
  <p>
    <strong>Unofficial, mobile-first academic portal for BSCS Batch 2024–28 at the Department of Computer Science (UBIT), University of Karachi.</strong>
  </p>
  <p>
    <a href="https://ubit-results-28.vercel.app/"><b>Live Portal</b></a> ·
    <a href="docs/INDEX.md"><b>Docs Index</b></a> ·
    <a href="docs/ARCHITECTURE.md"><b>Architecture</b></a> ·
    <a href="docs/API.md"><b>API Reference</b></a> ·
    <a href="docs/DATABASE.md"><b>Database &amp; RLS</b></a> ·
    <a href="docs/PRIVACY.md"><b>Privacy</b></a>
  </p>
</div>

## Overview

Built with a high-contrast **Neo-Brutalist** design system (UBIT crimson `#801618`, crisp `2px` black borders, hard offset shadows, and gold accents `#E6B400`), the portal lets BSCS Batch 2024–28 students calculate semester and cumulative GPAs across **Semesters 1–4** (plus Semester 5 planning), browse the class results directory, simulate target CGPAs, inspect official marksheet scans, and export clean single-page PDF transcripts.

## Core Features

- **Live Results Portal (`Sem 1–4`)**: Search by name or seat number, filter by semester or individual course, sort scores, and browse compact Neo-Brutalist rows on mobile or full spreadsheets on desktop.
- **Server-Side Privacy Masking**: Students can switch visibility to **Private** from their Profile. `/api/results` strips hidden students' marks to `null` before returning public responses—only the verified owner and admins can view them.
- **Exact GPA & CGPA Calculator**: Matches the University of Karachi 4.0 grading scale (including 50–56 step points `1.0–1.4`), collapsible semester accordions, sticky SGPA/CGPA jump bar, and `localStorage` draft persistence.
- **Target CGPA Advisor**: Simulates required semester GPAs to reach a target CGPA.
- **Single-Page PDF Transcript Generator**: Generates print-ready A4 PDFs client-side with an ink-friendly header, 4-cell KPI strip (`CGPA`, `Credits`, `Pass/Fail/Pending`, `Progress`), per-semester `SGPA` badges, `GP` column, optional Sem 5 support, and grading scale legend.
- **Guarded Admin Observability**: Admin-only view of `profiles.updated_at` / `created_at` timestamps and the `mark_audit_log` trail, guarded by PostgreSQL RLS (`is_admin()`).
- **Official Marksheets Archive**: Tracks scanned department marksheets for Semesters 1–3 in [`Results/`](Results/) and [`public/results/`](public/results/). See [`docs/RESULTS_ARCHIVE.md`](docs/RESULTS_ARCHIVE.md).

## Repository Structure

```text
ubit-gpa-calculator/
├── api/                    # Vercel serverless functions (results, leaderboard, submit, update-marks, update-visibility)
├── docs/                   # Documentation hub (INDEX, ARCHITECTURE, API, DATABASE, PRIVACY, RESULTS_ARCHIVE)
├── public/                 # Static assets, llms.txt, fallback-results.json, scanned marksheets (public/results/)
├── Results/                # Tracked original department marksheet scans
├── scripts/                # Utility scripts (e.g. dump-db.cjs)
├── src/
│   ├── components/         # UI modules (Calculator, ResultsPortal, StudentResultCard, Analytics, Header, Footer, Modals)
│   ├── lib/                # Pure logic (gpa.ts, utils.ts, transcriptGenerator.ts, validation.ts, shareUtils.ts)
│   ├── pages/              # Route views (LegalPage, TermsPage, PrivacyPage, GradingPage)
│   └── store/              # Zustand state stores (useAppStore.ts, useAuthStore.ts)
├── supabase/               # SQL schema, migrations, security-hardening.sql, admin-observability.sql
└── tests/                  # Vitest unit, integration, and load benchmark suites (16 files, 130+ tests)
```

## Quick Start (Local Development)

```bash
# 1. Install dependencies (Node 20+ recommended)
npm install

# 2. Configure environment variables
cp .env.example .env
# Set VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY (and optional SUPABASE_SERVICE_ROLE_KEY for server scripts)

# 3. Start local dev server
npm run dev

# 4. Run checks & production build
npx tsc --noEmit
npm test
npm run build
```

## Supabase Migrations (Run Order)

Execute in the Supabase SQL Editor for a fresh project:

1. `supabase/schema.sql` — Base tables (`profiles`, `student_results`, `leaderboard`).
2. `supabase/privacy-migration.sql` — Privacy visibility columns.
3. `supabase/migrate-sem3.sql` — Semester 3 columns (`cs451`–`cs461`).
4. `supabase/migrate-sem4.sql` — Semester 4 columns (`cs452`–`cs462`).
5. `supabase/security-hardening.sql` — `is_admin()`, `guard_profile()` trigger, `public_profile_visibility` view, `mark_audit_log`, locked RLS policies.
6. `supabase/admin-observability.sql` — `profiles.updated_at` column, `set_profiles_updated_at` trigger, admin-only `mark_audit_log` read policy.

See [`docs/DATABASE.md`](docs/DATABASE.md) for the complete schema and RLS policy matrix.

## Documentation Hub

| Document | Covers |
| --- | --- |
| [`docs/INDEX.md`](docs/INDEX.md) | Navigation map for all docs |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Frontend, API, Supabase & state flow |
| [`docs/API.md`](docs/API.md) | Serverless endpoints, auth, caching & payloads |
| [`docs/DATABASE.md`](docs/DATABASE.md) | Tables, views, triggers, audit log & RLS |
| [`docs/PRIVACY.md`](docs/PRIVACY.md) | Server-side masking & data minimization |
| [`docs/RESULTS_ARCHIVE.md`](docs/RESULTS_ARCHIVE.md) | Scanned marksheets catalogue |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Dev workflow, theme tokens & PR rules |

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS, Zustand, Framer Motion, Recharts, Lucide Icons
- **Backend**: Vercel Serverless Functions, Supabase (PostgreSQL 15, GoTrue Auth, RLS)
- **PDF & Export**: jsPDF + `jspdf-autotable` (lazy-loaded), `html2canvas`, `canvas-confetti`
- **Testing**: Vitest 5 (`happy-dom`)

*Disclaimer: Unofficial student-built tool. Not affiliated with or endorsed by the University of Karachi.*
