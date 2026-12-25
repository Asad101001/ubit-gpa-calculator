<div align="center">
  <img src="../public/images/ubit_logo.webp" alt="UBIT Logo" width="56" height="56" />
  <h1>Documentation Index</h1>
  <p>
    <img src="https://img.shields.io/badge/UBIT_BSCS-2024--28-801618?style=for-the-badge&logo=bookstack&logoColor=white" alt="Docs" />
    <img src="https://img.shields.io/badge/Guides-7_Documents-000000?style=for-the-badge&logo=markdown&logoColor=E6B400" alt="7 Documents" />
  </p>
</div>

---

## Navigation Map

```mermaid
flowchart TD
  Root["README.md<br/>Project Overview"] --> Arch["ARCHITECTURE.md<br/>SPA · Edge · Bundle Split"]
  Root --> API["API.md<br/>6 Serverless Endpoints"]
  Root --> DB["DATABASE.md<br/>Schema · Triggers · RLS"]
  Root --> Priv["PRIVACY.md<br/>Masking & Caveats"]
  Root --> Marks["RESULTS_ARCHIVE.md<br/>Scanned Marksheets"]
  Root --> Contrib["CONTRIBUTING.md<br/>Design Tokens & PRs"]

  API --> DB
  API --> Priv
  Arch --> API

  classDef root fill:#801618,stroke:#000,stroke-width:2px,color:#fff
  classDef doc fill:#fff,stroke:#000,stroke-width:2px,color:#000
  class Root root
  class Arch,API,DB,Priv,Marks,Contrib doc
```

## Guides

| Guide | Badge | Description |
| :--- | :---: | :--- |
| **[README.md](../README.md)** | ![Home](https://img.shields.io/badge/Overview-801618?style=flat-square) | Features, live link, performance snapshot, quick start, migration order |
| **[ARCHITECTURE.md](ARCHITECTURE.md)** | ![Arch](https://img.shields.io/badge/System-000000?style=flat-square) | Frontend modules, lazy-loading strategy, responsive images, test suites |
| **[API.md](API.md)** | ![API](https://img.shields.io/badge/Edge-1e293b?style=flat-square) | Serverless endpoints, auth gates, caching headers, response contracts |
| **[DATABASE.md](DATABASE.md)** | ![DB](https://img.shields.io/badge/SQL-0f766e?style=flat-square) | ER diagram, tables, views, triggers, `mark_audit_log`, RLS matrix |
| **[PRIVACY.md](PRIVACY.md)** | ![Privacy](https://img.shields.io/badge/Security-7c2d12?style=flat-square) | Server-side mark stripping, cache isolation, static-file caveats |
| **[RESULTS_ARCHIVE.md](RESULTS_ARCHIVE.md)** | ![Archive](https://img.shields.io/badge/Scans-E6B400?style=flat-square) | Catalogue of tracked department marksheet PDFs and images |
| **[CONTRIBUTING.md](../CONTRIBUTING.md)** | ![PR](https://img.shields.io/badge/Dev-4338ca?style=flat-square) | Neo-Brutalist design tokens, local setup, commit rules |
