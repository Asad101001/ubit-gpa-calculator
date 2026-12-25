<div align="center">
  <a href="https://ubit-results-28.vercel.app/">
    <img src="public/images/ubit_logo.webp" alt="UBIT Logo - University of Karachi" width="88" height="88" />
  </a>

  <h1>UBIT GPA Calculator &amp; Results Hub</h1>
  <p><strong>Unofficial, mobile-first academic suite for BSCS Batch 2024–28<br/>Department of Computer Science (UBIT), University of Karachi</strong></p>

  <p>
    <a href="https://ubit-results-28.vercel.app/"><img src="https://img.shields.io/badge/LIVE_PORTAL-ubit--results--28.vercel.app-801618?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Portal" /></a>
    <a href="https://github.com/Asad101001/ubit-gpa-calculator"><img src="https://img.shields.io/badge/BATCH-BSCS_2024--28-000000?style=for-the-badge&logo=academia&logoColor=E6B400" alt="BSCS Batch 2024-28" /></a>
    <img src="https://img.shields.io/badge/TESTS-135_PASSING-16a34a?style=for-the-badge&logo=vitest&logoColor=white" alt="Tests Passing" />
    <img src="https://img.shields.io/badge/SEMESTERS-1_--_4_(%2B5_PLAN)-E6B400?style=for-the-badge&logo=readthedocs&logoColor=000000" alt="Semesters 1-4" />
  </p>

  <p>
    <img src="https://img.shields.io/badge/React_19-111827?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite_8-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 8" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase" />
    <img src="https://img.shields.io/badge/Vercel_Serverless-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel" />
  </p>


  <p>
    <a href="docs/INDEX.md"><img src="https://img.shields.io/badge/Docs_Index-801618?style=flat-square&logo=bookstack&logoColor=white" alt="Docs Index" /></a>
    <a href="docs/ARCHITECTURE.md"><img src="https://img.shields.io/badge/Architecture-000000?style=flat-square&logo=diagramsdotnet&logoColor=E6B400" alt="Architecture" /></a>
    <a href="docs/API.md"><img src="https://img.shields.io/badge/API_Reference-1e293b?style=flat-square&logo=openapiinitiative&logoColor=white" alt="API Reference" /></a>
    <a href="docs/DATABASE.md"><img src="https://img.shields.io/badge/Database_%26_RLS-0f766e?style=flat-square&logo=postgresql&logoColor=white" alt="Database and RLS" /></a>
    <a href="docs/PRIVACY.md"><img src="https://img.shields.io/badge/Privacy-7c2d12?style=flat-square&logo=shield&logoColor=white" alt="Privacy" /></a>
    <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/Contributing-4338ca?style=flat-square&logo=github&logoColor=white" alt="Contributing" /></a>
  </p>
</div>

---

## Overview

Built with a high-contrast **Neo-Brutalist** design system (`#801618` UBIT crimson, crisp `2px` black borders, hard offset shadows, and `#E6B400` gold accents), this portal gives BSCS Batch 2024–28 students a fast, unified home to calculate semester and cumulative GPAs across **Semesters 1–4** (plus Semester 5 planning), browse the class results directory, simulate target CGPAs, inspect archived marksheets, and export print-ready single-page PDF transcripts.

## System at a Glance

```mermaid
flowchart LR
  subgraph Client["Browser SPA (React 19 + Vite 8)"]
    UI["Neo-Brutalist UI<br/>(Mobile & Desktop)"]
    Calc["GPA & Target Engine<br/>(utils.ts · gpa.ts)"]
    PDF["Lazy PDF Export<br/>(jsPDF + AutoTable)"]
    Charts["Lazy Charts<br/>(Recharts)"]
  end

  subgraph Edge["Vercel Edge / Serverless"]
    API_R["GET /api/results<br/>(Server-Side Masking)"]
    API_L["GET /api/leaderboard<br/>(Service-Role Read)"]
    API_S["POST /api/submit<br/>(Verified + Server Calc)"]
    API_M["POST /api/update-marks<br/>(Verified + Audit Log)"]
    API_V["POST /api/update-visibility<br/>(Hide + Drop LB Row)"]
    API_D["POST /api/admin-delete-user<br/>(Admin Only)"]
  end

  subgraph DB["Supabase (PostgreSQL 15 + GoTrue)"]
    Auth["JWT Auth"]
    PG["profiles · student_results<br/>leaderboard · mark_audit_log"]
    RLS["RLS + guard_profile()<br/>is_admin() · updated_at"]
  end

  UI --> Calc
  UI -. "dynamic import" .-> PDF
  UI -. "dynamic import" .-> Charts
  UI --> API_R & API_L & API_S & API_M & API_V & API_D
  UI --> Auth
  API_R & API_L & API_S & API_M & API_V & API_D --> PG
  PG --- RLS

  classDef primary fill:#801618,stroke:#000,stroke-width:2px,color:#fff
  classDef accent fill:#E6B400,stroke:#000,stroke-width:2px,color:#000
  classDef dark fill:#111827,stroke:#000,stroke-width:2px,color:#fff
  class UI,Calc primary
  class API_R,API_L,API_S,API_M,API_V,API_D accent
  class PG,Auth,RLS dark
```

## Core Features

| Module | Capability | Highlight |
| :--- | :--- | :--- |
| **Results Portal** | Search by name or seat number, filter by semester/course, sort marks | Compact Neo-Brutalist mobile rows + full desktop matrix |
| **Server-Side Privacy** | Private accounts masked to `null` inside `/api/results` | Requires `is_verified = true` for owner access; fails closed on DB error |
| **GPA & CGPA Calculator** | Exact University of Karachi 4.0 scale (including `50–56` step points `1.0–1.4`) | Shows `—` when empty, collapsible accordions, sticky jump bar |
| **Target CGPA Advisor** | Simulates required semester GPAs to reach a target CGPA | Instant improvement impact breakdown per course |
| **PDF Transcript Export** | Ink-friendly A4 single-page PDF generated 100% client-side | Lazy-loaded `vendor-pdf` (`jsPDF` + `jspdf-autotable`) |
| **Class Leaderboard** | Server-computed CGPA & `gpa1`–`gpa4` standings | Verified-only writes; auto-removed when account goes private |
| **Admin Observability** | `profiles.created_at` / `updated_at` timestamps + `mark_audit_log` | Locked behind PostgreSQL `public.is_admin()` RLS |
| **Marksheets Archive** | Scanned department marksheets for Semesters 1–3 | Catalogued in [`docs/RESULTS_ARCHIVE.md`](docs/RESULTS_ARCHIVE.md) |

## Performance & Quality Snapshot

| Metric | Mobile | Desktop |
| :--- | :---: | :---: |
| **Lighthouse Performance** | `93 / 100` | `99 / 100` |
| **Accessibility** | `97 / 100` | `97 / 100` |
| **Best Practices** | `100 / 100` | `100 / 100` |
| **SEO** | `100 / 100` | `100 / 100` |
| **Hero LCP Image** | `31.8 KB` (`720w` WebP) | `76.0 KB` (`1200w` WebP) |
| **Brand Logo** | `5.3 KB` (`96x96` WebP) | `5.3 KB` (`96x96` WebP) |

*Baseline measured via PageSpeed Insights prior to responsive hero `srcSet` and lazy `ProfileInsights` optimizations.*

## Repository Structure

```text
ubit-gpa-calculator/
├── api/                    # Vercel serverless handlers (6 endpoints)
├── docs/                   # Documentation hub (INDEX, ARCHITECTURE, API, DATABASE, PRIVACY, RESULTS_ARCHIVE)
├── public/                 # Static assets, WebP hero/logo, robots.txt, llms.txt, fallback-results.json, marksheets
├── Results/                # Tracked original department marksheet scans
├── scripts/                # Maintenance scripts (dump-db.cjs)
├── src/
│   ├── components/         # UI modules (Calculator, ResultsPortal, ProfilePage, Analytics, Header, Footer, Modals)
│   ├── lib/                # Pure logic (gpa.ts, utils.ts, transcriptGenerator.ts, validation.ts, shareUtils.ts)
│   ├── pages/              # Route views (LegalPage, TermsPage, PrivacyPage, GradingPage)
│   └── store/              # Zustand stores (useAppStore.ts, useAuthStore.ts)
├── supabase/               # SQL schema & ordered migrations (01–07)
└── tests/                  # Vitest unit, integration & load benchmark suites (16 files, 135 tests)
```

## Quick Start (Local Development)

```bash
# 1. Install dependencies (Node 20.19+ / 22+ recommended)
npm install

# 2. Configure environment variables
cp .env.example .env
# Set VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY (and optional SUPABASE_SERVICE_ROLE_KEY for server scripts)

# 3. Start local dev server
npm run dev

# 4. Verify types, tests, and production build
npx tsc --noEmit
npm test
npm run build
```

## Supabase Migration Order

Execute these scripts sequentially in the Supabase SQL Editor for a fresh project:

```mermaid
flowchart LR
  M1["1. schema.sql"] --> M2["2. privacy-migration.sql"] --> M3["3. migrate-sem3.sql"] --> M4["4. migrate-sem4.sql"] --> M5["5. security-hardening.sql"] --> M6["6. admin-observability.sql"] --> M7["7. security-hardening-v2.sql"]

  classDef step fill:#fff,stroke:#000,stroke-width:2px,color:#000
  classDef sec fill:#801618,stroke:#000,stroke-width:2px,color:#fff
  class M1,M2,M3,M4 step
  class M5,M6,M7 sec
```

1. `supabase/schema.sql` — Base tables (`profiles`, `student_results`, `leaderboard`).
2. `supabase/privacy-migration.sql` — Visibility flags (`show_results_publicly`, `is_hidden`).
3. `supabase/migrate-sem3.sql` — Semester 3 columns (`cs451`–`cs461`).
4. `supabase/migrate-sem4.sql` — Semester 4 columns (`cs452`–`cs462`).
5. `supabase/security-hardening.sql` — `is_admin()`, `guard_profile()` trigger, `public_profile_visibility` view, `mark_audit_log`, locked RLS policies.
6. `supabase/admin-observability.sql` — `profiles.updated_at` column, `set_profiles_updated_at` trigger, admin-only audit log read policy.
7. `supabase/security-hardening-v2.sql` — Ensures `leaderboard.gpa3`/`gpa4`, requires `p.is_verified = true` for owner reads of `student_results`, drops direct client write policies, ensures public leaderboard read policy.

## Documentation Hub

| Document | Focus |
| :--- | :--- |
| [`docs/INDEX.md`](docs/INDEX.md) | Visual navigation map for all documentation |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Topology, lazy-loading boundaries, and request flows |
| [`docs/API.md`](docs/API.md) | All 6 serverless endpoints, auth, caching & payloads |
| [`docs/DATABASE.md`](docs/DATABASE.md) | ER diagram, views, triggers, audit log & RLS matrix |
| [`docs/PRIVACY.md`](docs/PRIVACY.md) | Server-side masking, cache safety & static-file caveats |
| [`docs/RESULTS_ARCHIVE.md`](docs/RESULTS_ARCHIVE.md) | Scanned department marksheets catalogue |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Design tokens, coding guidelines & PR workflow |
| [`SECURITY.md`](SECURITY.md) | Vulnerability reporting & security boundaries |
| [`scripts/README.md`](scripts/README.md) | Maintenance & one-off data scripts catalogue |
| [`supabase/README.md`](supabase/README.md) | SQL schema & migration file catalogue |

<div align="center">
  <br/>
  <img src="https://img.shields.io/badge/Crafted_by-Asad-801618?style=flat-square&logo=github&logoColor=white" alt="Crafted by Asad" />
  <br/>
  <sub>Unofficial student-built tool. Not affiliated with or endorsed by the University of Karachi.</sub>
</div>
