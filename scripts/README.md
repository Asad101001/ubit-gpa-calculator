<div align="center">
  <h1>Utility Scripts</h1>
  <p>
    <img src="https://img.shields.io/badge/Directory-scripts%2F-000000?style=for-the-badge&logo=gnubash&logoColor=E6B400" alt="scripts/" />
  </p>
</div>

---

| Script | Type | Purpose |
| :--- | :---: | :--- |
| `dump-db.cjs` | Active (`npm run db:dump`) | Exports a masked snapshot to `public/fallback-results.json` using `SUPABASE_SERVICE_ROLE_KEY`. |
| `audit_pagespeed.py` | Utility | Helper for checking PageSpeed Insights metrics. |
| `optimize_images.py` | Utility | Image resizing/compression helper for `public/images/`. |
| `process_real_logo.py` | Utility | Prepares logo assets for header/icons. |
| `generate_og_image.py` | Utility | Generates social preview (`og-preview.png`). |
| `generate_official_pdf_report.py` | One-off / Report | Generates batch report PDFs from verified records. |
| `build_verified_sem3_data.py` | One-off Import | Builds verified Semester 3 data structures. |
| `import_sem3_results.py` | One-off Import | Imports Semester 3 results into Supabase. |
| `sync_sem3_gazette.py` | One-off Import | Syncs Semester 3 gazette entries. |

> **Note on `.patch` files**: Applied `.patch` files are not stored in `scripts/`. Git itself stores the complete history of every patch permanently — run `git log -p` or `git show <commit>` to inspect any past change.
