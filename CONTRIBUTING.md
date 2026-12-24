# Contributing to UBIT GPA Calculator & Results Hub

Thank you for contributing to the UBIT GPA Calculator & Results Hub (BSCS Batch 2024–28).

## Development Setup

1. **Fork & clone**:
   ```bash
   git clone https://github.com/Asad101001/ubit-gpa-calculator.git
   cd ubit-gpa-calculator
   ```
2. **Install dependencies** (Node 20.19+ / 22+ recommended for Vite 8 & Vitest 5):
   ```bash
   npm install
   ```
3. **Environment variables**: Copy `.env.example` to `.env` and fill in:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
   Never commit `.env` or `SUPABASE_SERVICE_ROLE_KEY`.
4. **Run locally**:
   ```bash
   npm run dev
   ```
5. **Verify before opening a PR**:
   ```bash
   npx tsc --noEmit
   npm test
   npm run build
   ```

## Design & Code Guidelines

- **TypeScript**: Keep types strict; update unit/integration tests when modifying calculation or API logic.
- **Neo-Brutalist Theme**:
  - Brand crimson: `#801618` (hover `#9b1b1e`)
  - Accent gold: `#E6B400`
  - Crisp borders: `border-2 border-black`
  - Hard offset shadows: `shadow-[2.5px_2.5px_0px_0px_#000]` on mobile, `shadow-[4px_4px_0px_0px_#000]` on desktop (avoid blurry SaaS drop shadows).
- **Mobile First**: Keep lists scannable and avoid deep vertical card stacks.
- **Single Source of Truth**: Use `src/lib/utils.ts` for course catalogs, grading points, and letter grades; do not duplicate grading scales across components.
- **Privacy & Security**:
  - Never expose `email` or `ip_address` in public endpoints.
  - Always mask hidden students' marks server-side in `api/results.ts`.
  - Document any schema or RLS changes inside `supabase/` and `docs/DATABASE.md`.

## Pull Request Process

1. Create a feature branch: `git checkout -b feat/your-change`.
2. Use conventional commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`).
3. Confirm `npm test` and `npm run build` pass, and update relevant docs under `docs/`.
4. Open a Pull Request targeting `main`.
