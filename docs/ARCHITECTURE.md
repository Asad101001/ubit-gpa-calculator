<div align="center">
  <h1>System Architecture</h1>
  <p>
    <img src="https://img.shields.io/badge/Frontend-React_19_+_Vite_8-61DAFB?style=for-the-badge&logo=react&logoColor=000" alt="Frontend" />
    <img src="https://img.shields.io/badge/Runtime-Vercel_Serverless-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" />
    <img src="https://img.shields.io/badge/Data-Supabase_PG15-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
  </p>
</div>

---

## High-Level Topology

```mermaid
flowchart LR
  User["Browser<br/>(Mobile / Desktop)"] --> SPA["React 19 + Vite 8 SPA<br/>(Zustand + Tailwind)"]
  SPA --> Engine["Pure Calc Engine<br/>(utils.ts · gpa.ts)"]
  SPA --> Edge["Vercel Serverless API<br/>(/api/*)"]
  SPA --> GoTrue["Supabase GoTrue Auth"]
  Edge --> PG["Supabase PostgreSQL 15<br/>(RLS + Triggers)"]
  GoTrue --> PG

  classDef ui fill:#801618,stroke:#000,stroke-width:2px,color:#fff
  classDef edge fill:#E6B400,stroke:#000,stroke-width:2px,color:#000
  classDef db fill:#111827,stroke:#000,stroke-width:2px,color:#fff
  class User,SPA,Engine ui
  class Edge edge
  class GoTrue,PG db
```

## Bundle Splitting & Lazy-Loading Strategy

Heavy third-party libraries are intentionally isolated behind dynamic imports so students on mobile data do not download PDF or charting code during initial paint.

```mermaid
flowchart TD
  Initial["Initial Load<br/>(Home + Header + BottomNav)"] --> Calc["Lazy: Calculator / TargetCGPA / Leaderboard"]
  Initial --> Res["Lazy: ResultsPortal"]
  Initial --> Prof["Lazy: ProfilePage"]
  Calc -. "dynamic import on click" .-> PDF["vendor-pdf (jsPDF + AutoTable)"]
  Res -. "dynamic import on click" .-> PDF
  Calc -. "lazy route" .-> Analytics["Analytics -> vendor-charts (Recharts)"]
  Prof -. "React.lazy + Suspense" .-> Insights["ProfileInsights -> vendor-charts (Recharts)"]

  classDef fast fill:#16a34a,stroke:#000,stroke-width:2px,color:#fff
  classDef route fill:#E6B400,stroke:#000,stroke-width:2px,color:#000
  classDef heavy fill:#801618,stroke:#000,stroke-width:2px,color:#fff
  class Initial fast
  class Calc,Res,Prof route
  class PDF,Analytics,Insights heavy
```

## Responsive Media Pipeline

- **Hero LCP image**: Preloaded conditionally via `media` queries in `index.html` and served with `srcSet` in `HomePage.tsx`:
  - Mobile (`<= 640px`): `/images/ubit_building_day_mobile.webp` (`720w`, `31.8 KB`)
  - Desktop (`>= 641px`): `/images/ubit_building_day.webp` (`1200w`, `76.0 KB`)
- **Header brand logo**: `/images/ubit_logo.webp` (`96x96`, `5.3 KB`) rendered at `36x36` (`> 2.5x` retina density).

## Core Modules (`src/`)

| Path | Responsibility |
| :--- | :--- |
| `src/store/useAppStore.ts` | Active view, calculator drafts (`localStorage`), UI state |
| `src/store/useAuthStore.ts` | Supabase session, profile timestamps, duplicate `seat_no` signup handling |
| `src/lib/utils.ts` | Single source of truth for `SEM1_COURSES`–`SEM5_COURSES`, grading points & colors |
| `src/lib/gpa.ts` | Weighted SGPA/CGPA calculations and partial-semester detection |
| `src/lib/transcriptGenerator.ts` | Client-side A4 PDF transcript generator (`computeSemStats`, `computeCumulativeSummary`, `generateTranscriptPDF`) |
| `src/lib/useEscapeKey.ts` | Shared keyboard accessibility hook for modals |

## Test Coverage (`tests/`)

- **Unit**: GPA math, validation, leaderboard sorting, target CGPA simulation, results helpers, share utilities, and PDF transcript calculations.
- **Integration**: All 6 serverless handlers (`/api/results`, `/api/leaderboard`, `/api/submit`, `/api/update-marks`, `/api/update-visibility`, `/api/admin-delete-user`) and auth store flows.
- **Load Benchmarks**: 20,000 GPA calculations, 2,000-row roster search latency, and 200 concurrent serverless edge requests.
