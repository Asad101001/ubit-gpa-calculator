# System Architecture

## High-Level Flow

```mermaid
flowchart LR
  User["Browser (Mobile / Desktop)"] --> UI["React 19 + Vite SPA"]
  UI --> Calc["Client GPA / Transcript Engine<br/>(gpa.ts, utils.ts, transcriptGenerator.ts)"]
  UI --> API["Vercel Serverless API<br/>(/api/*)"]
  UI --> Auth["Supabase GoTrue Auth"]
  API --> DB["Supabase PostgreSQL + RLS"]
  Auth --> DB
```

## Frontend (`src/`)

- **State Management**: Zustand stores (`useAppStore.ts`, `useAuthStore.ts`) managing active view, auth session, and profile (`created_at`, `updated_at`, `is_admin`, `is_verified`, `show_results_publicly`).
- **Core Modules (`src/lib/`)**:
  - `utils.ts` — Single source of truth for `SEM1_COURSES`–`SEM5_COURSES`, `getGradePoint`, `getLetterGrade`, and color helpers.
  - `gpa.ts` — Weighted SGPA/CGPA calculations and partial-semester detection.
  - `transcriptGenerator.ts` — Lazy-loaded jsPDF + `jspdf-autotable` A4 transcript generator (`computeSemStats`, `computeCumulativeSummary`, `generateTranscriptPDF`).
  - `useEscapeKey.ts` — Accessible `Escape` key handler shared by modals.
- **Lazy Loading**: `jspdf` / `jspdf-autotable` (`vendor-pdf`) is dynamically imported only when a user clicks **Download PDF Transcript**, keeping initial bundle size lean.
- **Responsive Design**: Bold Neo-Brutalist theme (UBIT crimson `#801618`, black `2px` borders, hard offset shadows) with compact mobile rows in `ResultsPortal`, a `2×2` feature grid on `HomePage`, collapsible semester accordions in `Calculator`, and a consolidated mobile `Footer` with `MobileBottomNav`.

## Backend (`api/` & `supabase/`)

- Vercel serverless functions enforce server-side privacy masking, server-computed leaderboard scores, and verified mark updates.
- PostgreSQL Row-Level Security (RLS) + triggers (`guard_profile`, `set_profiles_updated_at`) protect role flags, timestamps, and audit history.
- See [`DATABASE.md`](DATABASE.md) and [`API.md`](API.md) for full details.

## Testing (`tests/`)

- **Unit tests**: GPA engine, validation, leaderboard sorting, target CGPA math, results helpers, share utilities, and real `transcriptGenerator` exports.
- **Integration tests**: API handlers (`/api/results`, `/api/leaderboard`, `/api/submit`, `/api/update-marks`, `/api/update-visibility`, admin deletion) and auth flows.
- **Load benchmark**: Calculation throughput, roster filtering latency, and simulated concurrent serverless requests.
