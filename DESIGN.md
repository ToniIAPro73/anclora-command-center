# DESIGN.md — Anclora Command Center

> **Document status:** Pilot active (2026-12-31) — following `D-2026-0075` (`DESIGN_ADOPTION_STANDARD.md`).
> **Canonical parent:** `@anclora/design-system` (`v1.0.0`, imported before `src/index.css`).
> **Product scope:** `anclora-command-center` (Vite 8, React 19, TypeScript 5.9, Vitest).
> **Adoption state in DS inventory:** `SUBSTANTIAL` (reference consumer of `@anclora/design-system`).

## 1. Visual Identity & Brand Principles
- Operational control plane for the Anclora ecosystem over AOS + Anclora Knowledge + AKG.
- Multilingual (`es`/`en`/`de`), zero emoji, official `BrandLogo` / DS primitives (`Button`, `StatusBadge`, `EmptyState`, `DashboardShell`).

## 2. Inheritance vs Product-Specific Tokens
| Layer | Inherited from `@anclora/design-system` | Command Center (`src/index.css`) | Status |
| --- | --- | --- | --- |
| Primary Accent | `--coin-command` (`product.css:273`) | Dark `--accent: #6C63FF`, Light `--accent: #4F47D8` | Conforme |
| Dark Canvas | `.product-anclora-command-center --bg: #121021` (`product.css:267`) | `--background: #121021`, `--surface: #171426`, `--card: #1E1A2E`, `--elevated: #29244A` | Conforme |
| Light Canvas | `[data-theme="light"]` | `--background: #F4F7FF`, `--surface: #FFFFFF`, `--card: #F8FAFF` | Conforme (family-matched) |
| Borders | DS neutral borders failed contrast against purple canvas | `--border: #706A9B` (dark), `#77759B` (light), guarded by `src/a11y/contrast.test.ts` | Desviación justificada (medida) |
| Focus / Status | `--focus-ring`, `--status-*-surface/text/border`, `--text-link` | Inherited directly from DS `tokens/semantic.css` | Conforme |
| Typography | `--font-internal` | `DM Sans` + `JetBrains Mono` | Conforme |

## 3. Color Palette & Dual-Theme Contrast
- **Dark:** bg `#121021`, text `#EAE8F5`, secondary `#C7C2EA`, muted `#8F89C6`, accent `#6C63FF`, text-on-accent `#050B18`, secondary `#5FA8FF`.
- **Light:** bg `#F4F7FF`, surface `#FFFFFF`, text `#15142A`, secondary `#3D3A68`, muted `#5B587F`, accent `#4F47D8`, text-on-accent `#FFFFFF`.
- All semantic borders and pairs are enforced by `src/a11y/contrast.test.ts`.

## 4. Layout & Accessibility (WCAG 2.2 AA)
- **Representative screen:** `Overview` (`/` — `DashboardShell` + `OperationalView`).
- **Structure:** Fixed/responsive sidebar nav (`Overview`, `Products`, `Repositories`, `Services`, `Knowledge`, `Publicación`, `Accesos`), topbar with theme/language switchers + global search, hero status summary, KPI metric grid, operational attention/issues list, and conflicts summary.
- **Data contracts:** strictly read from AOS/Knowledge/AKG adapters (`src/adapters/*`, `src/contracts/types.ts`). Zero contract mutations permitted during visual pilots.
