<div align="center">
  <img src="public/images/ubit_logo.webp" alt="UBIT Logo" width="56" height="56" />
  <h1>Contributing Guide</h1>
  <p>
    <img src="https://img.shields.io/badge/PRs-Welcome-801618?style=for-the-badge&logo=git&logoColor=white" alt="PRs Welcome" />
    <img src="https://img.shields.io/badge/Style-Neo--Brutalist-000000?style=for-the-badge&logo=css3&logoColor=E6B400" alt="Neo-Brutalist" />
    <img src="https://img.shields.io/badge/Tests-Vitest_5-16a34a?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest 5" />
  </p>
</div>

---

## Development Workflow

```mermaid
flowchart LR
  Fork["Fork & Clone"] --> Branch["git checkout -b feat/topic"]
  Branch --> Code["Edit Code & Docs"]
  Code --> Check["tsc --noEmit · npm test · npm run build"]
  Check --> PR["Open PR to main"]

  classDef step fill:#fff,stroke:#000,stroke-width:2px,color:#000
  classDef gate fill:#801618,stroke:#000,stroke-width:2px,color:#fff
  class Fork,Branch,Code,PR step
  class Check gate
```

## Setup

1. **Clone & install** (`Node 20.19+` / `22+` recommended for Vite 8 and Vitest 5):
   ```bash
   git clone https://github.com/Asad101001/ubit-gpa-calculator.git
   cd ubit-gpa-calculator
   npm install
   ```
2. **Environment variables**: Copy `.env.example` to `.env`:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
   Never commit `.env` or `SUPABASE_SERVICE_ROLE_KEY`.
3. **Run & verify**:
   ```bash
   npm run dev
   npx tsc --noEmit && npm test && npm run build
   ```

## Neo-Brutalist Design Tokens

| Token | Value | Badge Preview | Usage |
| :--- | :--- | :---: | :--- |
| **UBIT Crimson** | `#801618` | ![#801618](https://img.shields.io/badge/-%23801618-801618?style=flat-square) | Primary CTAs, hero pill, active tabs |
| **Crimson Hover** | `#9B1B1E` | ![#9B1B1E](https://img.shields.io/badge/-%239B1B1E-9B1B1E?style=flat-square) | Button hover states |
| **Accent Gold** | `#E6B400` | ![#E6B400](https://img.shields.io/badge/-%23E6B400-E6B400?style=flat-square) | Highlights, marksheets badge, dark contrast accents |
| **Ink Black** | `#000000` | ![#000000](https://img.shields.io/badge/-%23000000-000000?style=flat-square) | `border-2 border-black` and hard offset shadows |
| **Mobile Shadow** | `2.5px 2.5px 0 #000` | ![shadow](https://img.shields.io/badge/Hard_Offset-000000?style=flat-square) | Cards & buttons on mobile (avoid blurry SaaS shadows) |
| **Desktop Shadow** | `4px 4px 0 #000` | ![shadow](https://img.shields.io/badge/Hard_Offset-000000?style=flat-square) | Cards & modals on desktop |

## Engineering Rules

- **Single Source of Truth**: Keep course catalogs, grade points, and letter grades exclusively in `src/lib/utils.ts`.
- **Minimum Readability**: Keep body/badge text at `text-[11px]` or larger on mobile.
- **Keep Bundles Lean**: Lazy-load heavy dependencies (`jspdf`, `recharts`) behind `import()` or `React.lazy`.
- **Security & Privacy**:
  - Never return `email` or `ip_address` from public endpoints.
  - Always mask hidden students' marks server-side in `api/results.ts` and require `is_verified = true` for owner access and leaderboard submissions.
  - Document any SQL or RLS changes in `supabase/` and `docs/DATABASE.md`.

## Commit Convention

Use conventional commits: `feat:`, `fix:`, `perf:`, `docs:`, `test:`, `chore:`.
