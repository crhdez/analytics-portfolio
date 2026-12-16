# Analytics Portfolio (`crhdez.github.io/analytics-portfolio`)

* **Author:** Cinthya Rodriguez (`crhdez`)
* **Date:** 2026-12-14

## Overview

A static React, TypeScript, and Vite web portfolio hosted on GitHub Pages (`https://crhdez.github.io/analytics-portfolio/`) for **Cinthya Rodriguez, PhD** (Senior Data Analyst). It gives hiring managers and analytics leads a fast, executive landing page to explore interactive dashboards paired with production-grade SQL case studies across both gaming and non-gaming domains, mapped to her four resume tracks:

1. **Track A — Ad Monetization** (Gaming)
2. **Track B — Product & Growth** (Gaming / Consumer)
3. **Track C — Analytics Engineering & Data Governance** (Non-Gaming)
4. **Track D — Revenue, Marketing & GTM** (Non-Gaming SaaS)

Dashboard layouts reflect the structure and visual hierarchy of her uploaded example PDFs (KPI strip -> trend + breakdown -> diagnostic table) while strictly using **100% synthetic, NDA-safe company names, metrics, and datasets**.

## Analysis

The 7-lens Goldfish review surfaced three core contradictions and resolved them with concrete design transforms:

1. **Contradiction — Live SQL Feel vs. Zero Heavy Browser Runtime (No DuckDB-Wasm / Pyodide):**
   * *Risk:* If a visitor filters a chart while the SQL snippet below stays frozen, the pairing feels disconnected.
   * *Transform (Parameterized SQL Mirroring):* Precomputed synthetic datasets filter in under 1 ms in React state, and the paired SQL panel dynamically updates its `WHERE` clause parameters (highlighting changed lines) with a one-click copy button.
2. **Contradiction — Four Distinct Career Tracks vs. a 30-Second Executive Scan:**
   * *Risk:* Presenting 4 tracks × 2 modes (Dashboards vs. SQL) × 2 domains as a 16-item catalog causes choice paralysis.
   * *Transform (Unified Track Cards + Resume Deep Links):* Present 4 focused Track Cards that each open a unified view pairing the interactive dashboard directly with its SQL case study and reconciled output table, plus URL query presets (`?track=ad-monetization`, `?track=product-growth`, `?track=analytics-eng`, `?track=revenue-gtm`) so each tailored PDF resume lands the hiring manager directly on their relevant track.
3. **Contradiction — 100% Synthetic Data vs. Senior-Level Production Realism:**
   * *Risk:* Hand-typed JSON for charts and tables drifts out of sync (e.g., KPI card totals disagreeing with table sums), and overly smooth fake data fails to show diagnostic skill.
   * *Transform (Seeded Deterministic Generator with Injected Anomalies):* A single seeded Bun script (`scripts/generate_data.ts`) generates all chart series, KPI totals, and SQL output tables together so every number reconciles to the penny, with intentional anomalies injected (e.g., an iOS eCPM drop from a mediation floor change, a billing-vs-ledger gap, or a holdout-reassignment bug) that the paired SQL directly diagnoses.

### Additional Risks Flagged
* **GitHub Pages SPA 404s:** `BrowserRouter` under `/analytics-portfolio/` breaks on refresh unless mitigated; using query-parameter routing (`?track=...&view=...`) eliminates 404s with zero extra router boilerplate.
* **NDA Leakage via Structural Mirroring:** Mirroring example PDFs too literally (proprietary game-loop labels or real revenue curves) risks NDA exposure. Only visual architecture and hierarchy are preserved; all entities use synthetic names (e.g., *NovaQuest Studios*, *PulseFlow SaaS*).
* **The "So What?" Framing Gap:** Every case study requires a 2-sentence *Problem -> Method -> Decision* header so non-technical hiring managers grasp impact in 10 seconds while Staff/Lead analysts inspect SQL rigor (grain safety, fan-out prevention, null handling, holdout checks).

### Reference Architecture Patterns (Extracted from Uploaded PDFs — 100% Synthetic Transfer)
Inspecting 4 representative reference PDFs revealed four recurring structural patterns that define Cinthya's real analytical style (strictly transferring layout and methodology, never real company/game names or numbers):
* **Executive KPI & Delta Scorecards (Track A):** Multi-select filter bar (Date, Product, OS) -> YTD + Record High/Low KPI strip -> `DoD / WoW` and `Last 7d vs. Prior 7d` tables with semantic delta badges and explicit data-source labels -> stacked monthly bars and YTD trend lines.
* **Cohort & Acquisition Quality with Maturity Guardrails (Track B):** Multi-tab layout (`Daily Health`, `Acquisition & Cohort Quality`, `Raw Data`), dual-axis Revenue vs. Spend and Installs vs. CPI combos, stacked tenure/paid-vs-organic area charts, D7 fROAS and D0–D28 cohort maturation curves, plus inline **methodology callouts** (e.g., data-derived D7 maturity cutoffs so immature cohorts do not artificially drag trends down).
* **Experimentation Rigor & Root-Cause Decomposition (Track B / C):** Executive verdict header -> denominator/metric-integrity reconciliation -> statistical rigor table (`n`, `95% CI`, `% lift`, SRM `χ²` flag) -> post-ramp daily trend -> same-segment routing/mix checks -> explicit *"What remains unverified / next data needed"* governance table.
* **3-Tier Finance Reconciliation Rollup (Track D):** Concise *"How to use this report & Definitions"* header -> cascading filters -> three reconciled drill-down tables (Unit Summary -> Platform × Channel -> Granular Detail), each ending with an exact `Total` row.

## Goals vs. Non-Goals

* **In-Scope Goals (v1):**
  * Executive landing page with fast (<30s) scan and 4 Track Cards (A–D) spanning gaming and non-gaming domains.
  * One reusable dashboard/case-study shell (`KpiStrip`, `FilterBar`, `ChartCard`, `SqlCaseStudyPanel`, `OutputTable`) driven by typed track configs.
  * Interactive filterable charts paired with copyable, production-grade SQL (CTEs, window functions, cohort joins, holdout validation, anti-join reconciliation) and reconciled output tables.
  * Resume deep-linking via `?track=...` query parameters.
  * Automated GitHub Actions deployment to `https://crhdez.github.io/analytics-portfolio/` with `biome` and `tsc` checks.
* **Out-of-Scope Non-Goals (Deferred):**
  * Live in-browser SQL or Python execution (no DuckDB-Wasm, Pyodide, or backend API).
  * Arbitrary ad-hoc SQL editor, custom CSV upload, user accounts, or server-side persistence.
  * Basic SQL tutorial/theory sections (`SELECT`/`GROUP BY` primers).
  * Heavy CMS or blog engine.

## Alternatives Weighed

* **DuckDB-Wasm / Pyodide (Live Browser Execution):** Rejected for v1 due to multi-megabyte cold loads and fragile mobile UX; parameterized SQL mirroring over precomputed synthetic data delivers the interactive feel at zero runtime cost.
* **Full ECharts (`echarts`) vs. Recharts:** Chose **Recharts** for v1 (smaller bundle, declarative React/SVG, straightforward Tailwind tooltips); only add tree-shaken `echarts/core` if a specific track strictly requires a heatmap or waterfall chart Recharts cannot render cleanly.
* **Shiki vs. `prism-react-renderer`:** Chose **`prism-react-renderer`** (SQL grammar only) for synchronous rendering, tiny bundle size, and straightforward line-level highlighting of dynamic `WHERE` clauses.
* **`BrowserRouter` + `404.html` Hack vs. Query-Parameter Routing:** Chose **URL query parameters (`?track=...&view=...`)** to avoid GitHub Pages subpath refresh 404s and simplify deep-linking from PDF resumes.
* **Hand-Authored JSON vs. Seeded Generator Script:** Chose a **deterministic Bun generator script** so KPI cards, chart series, and SQL output tables always reconcile identically.

## Key Decisions & Staging for Next Steps

1. **Decisions to Confirm Before Drafting / Coding:**
   * Unified Track Cards (each track opens Dashboard + Paired SQL together, with a toggle to focus on either) vs. separate top-level "Dashboards" and "SQL" silos.
   * Reference PDF inspection: extract visual hierarchy and chart types from `Dashboard example/` without copying any real names or numbers.
   * Confirm **Recharts** + **`prism-react-renderer`** + **query-parameter routing**.
2. **Recommended Staging:**
   * **Stage 1:** Scaffold Vite + React + TypeScript + Tailwind + Biome in `/root/project/analytics-portfolio`, configure `base: '/analytics-portfolio/'` and GitHub Actions Pages workflow, apply Impeccable UI tokens, and build the executive landing page.
   * **Stage 2:** Build the seeded synthetic data generator, shared dashboard/SQL primitives, and flagship Track A (Ad Monetization) end-to-end.
   * **Stage 3:** Populate Tracks B (Product & Growth), C (Analytics Engineering / Governance), and D (Revenue / Marketing / GTM) using the shared primitives.
   * **Stage 4:** Run `biome check`, `tsc --noEmit`, NDA-safety audit, responsive/accessibility checks, and deploy live to GitHub Pages.
