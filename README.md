<div align="center">

# Cinthya Rodriguez, PhD — Analytics & SQL Portfolio

**Interactive Data Analytics Dashboards & Production SQL Case Studies (Gaming & SaaS)**

[![Live Demo](https://img.shields.io/badge/Live_Portfolio-18181B?style=for-the-badge&logo=githubpages&logoColor=white)](https://crhdez.github.io/analytics-portfolio/)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/cinthya-rodriguez-doctor/)
[![GitHub Profile](https://img.shields.io/badge/GitHub-crhdez-24292F?style=for-the-badge&logo=github&logoColor=white)](https://github.com/crhdez)

</div>

---

## Overview

An interactive web portfolio showcasing end-to-end analytical workflows across **Ad Monetization**, **Product & Growth Experimentation**, **Analytics Engineering & Data Governance**, and **Revenue / Marketing / GTM**.

Every case study pairs **filterable executive dashboards** with **production-grade SQL** (CTEs, window functions, cohort maturity cutoffs, `FULL OUTER JOIN` reconciliation audits, `QUALIFY ROW_NUMBER()` fan-out remediation, and `GROUPING SETS` finance rollups) powered by representative demo datasets.

---

## Featured Case Study Tracks

| Track | Domain | Highlights | Direct Link |
| :--- | :--- | :--- | :--- |
| **Track A — Ad Monetization & Mediation Yield** | Gaming (*NovaQuest Studios*) | Executive YTD & DoD/WoW scorecards, eCPM vs. DAU variance decomposition, Ad-Format & Placement cannibalization lab, AI-assisted Daily Ad Health Digest, and Mediation vs. Direct-API reconciliation SQL. | [Open Track A](https://crhdez.github.io/analytics-portfolio/?track=ad-monetization) |
| **Track B — Product & Growth Experimentation** | Gaming / Consumer (*NovaQuest Studios*) | Data-derived D7 maturity cutoffs, Installs vs. CPI, D7 fROAS & D0–D28 cohort maturation, Hybrid Ads + IAP LiveOps weekend tracker (whale-safe caps), and A/B statistical rigor (`95% CI`, SRM `χ²`, holdout validation). | [Open Track B](https://crhdez.github.io/analytics-portfolio/?track=product-growth) |
| **Track C — Analytics Engineering & Data Governance** | SaaS (*PulseFlow Cloud*) | Automated `>15%` source-vs-warehouse discrepancy monitoring, `~4x` dbt grain fan-out remediation (`QUALIFY ROW_NUMBER()`), date-partitioned query latency benchmarks, and pipeline SLA tracking. | [Open Track C](https://crhdez.github.io/analytics-portfolio/?track=analytics-eng) |
| **Track D — Revenue, Marketing & GTM** | B2B SaaS (*PulseFlow Cloud*) | 3-tier Finance ARR reconciliation rollup (`GROUPING SETS`), Marketing Spend vs. New ARR, NRR / Blended CAC / LTV:CAC unit economics, and multi-touch attribution SQL. | [Open Track D](https://crhdez.github.io/analytics-portfolio/?track=revenue-gtm) |

---

## Key Features

- **Parameterized SQL Mirroring:** Selecting filters (`OS`, `Title`, `Channel`, `Pipeline`, `Segment`, `Quarter`) updates KPIs, charts, and reconciled tables in real time while dynamically syncing active predicates into the paired SQL `WHERE` clauses with highlighted lines and one-click copy.
- **Production Multi-Tab BI Layout:** Gaming tracks mirror multi-tab executive workspaces (`Overview & Reconciliation`, `Ad Formats & Placements`, `AI Digest & Production SQL`, `UA & Cohort Health`, `LiveOps (Ads + IAP)`, `A/B Rigor & Production SQL`).
- **Deep-Linkable Views:** Share direct links to any track via `?track=ad-monetization`, `?track=product-growth`, `?track=analytics-eng`, or `?track=revenue-gtm`.

---

## Tech Stack

- **Frontend:** React 19 · TypeScript · Vite · Tailwind CSS v4
- **Data Visualization & Code:** Recharts · `prism-react-renderer` · `lucide-react`
- **Tooling & Deployment:** Bun · Biome · GitHub Actions → GitHub Pages

---

## Local Development

```bash
bun install
bun run dev
```

### Quality & Production Build

```bash
bunx biome check src
bunx tsc --noEmit
bun run build
```
