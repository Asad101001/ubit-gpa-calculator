# Architecture Overview

## Stack
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS, Zustand, Framer Motion, Recharts.
- **PDF Generation:** `jspdf` + `jspdf-autotable` (lazy-loaded on click via dynamic `import()` so initial load stays fast).
- **Backend:** Vercel Edge Serverless Functions (`api/*.ts`).
- **Database & Auth:** Supabase PostgreSQL with RLS, triggers, and JWT authentication.

## Key Modules
- `src/components/Calculator.tsx` — Collapsible semester accordions (Sem 4 open by default) with a sticky SGPA/CGPA jump bar.
- `src/components/ResultsPortal.tsx` — Fetches `/api/results` (with optional owner/admin JWT), displays numeric marks cleanly without cluttered letter-grade pills.
- `src/components/ProfilePage.tsx` — Student profile, mark editor, and guarded Admin Panel (`is_admin` gated) with `created_at` / `updated_at` timestamps and recent `mark_audit_log` observability.
- `src/components/TargetCGPA.tsx` — Target CGPA advisor across Semesters 1–5.
- `src/lib/useEscapeKey.ts` — Shared keyboard handler for closing modals with `Escape`.
- `src/lib/utils.ts` — Single source of truth for the UBIT 4.0 grading scale and Semester 1–5 course catalog.
