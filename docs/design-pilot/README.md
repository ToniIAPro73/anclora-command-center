# Piloto de diseño — Anclora Command Center (`D-2026-0075`)

- **Pantalla representativa:** `Overview` (`/` — `DashboardShell` + `OperationalView`).
- **Coherencia DS:** consumidor de referencia (`SUBSTANTIAL`) de `@anclora/design-system@1.0.0`. Colores, foco y estados semánticos alineados; bordes locales (`#706A9B`/`#77759B`) protegidos por `src/a11y/contrast.test.ts`.
- **Stitch (proyecto `projects/10760288804163540098`, asset `assets/0df90cd5e584490a9d6ba6be4c7eee94`, datos sintéticos):**
  - Claro desktop: `docs/design-pilot/evidence/stitch/stitch-overview-light.{html,png}` (`h1=1`, `aria-current="page"`).
  - Oscuro desktop: `docs/design-pilot/evidence/stitch/stitch-overview-dark.{html,png}` (`h1=1`, `aria-current="page"`).
  - Oscuro móvil: `docs/design-pilot/evidence/stitch/stitch-overview-mobile-dark.{html,png}` (`h1=1`, `aria-current="page"`).
- **Comparación y mejoras aplicadas:** Se conserva la arquitectura real (adaptadores AOS/Knowledge/AKG intactos). Mejoras aplicadas:
  - Añadido `aria-current="page"` al enlace activo en `src/shell/DashboardShell.tsx` (`ariaCurrentMin: 0` → `1`).
  - Regla `@media (max-width: 640px)` en `src/App.css` sobre `.cc-header`, `.cc-header__left`, `.cc-header__right` (`overflowCount: 2` → `0` en `390px`).
  - Cierre por `Escape` añadido al popover de notificaciones en `src/shell/DashboardShell.tsx`.
  - Mocks sintéticos `/api/*` (`page.route`) en `scripts/runtime-overview-qa.mjs` (`consoleErrorsCount: 24` → `0`).
- **Validaciones:** `npm test` (Vitest + server + `accessAdmin` 10/10 + `contrast.test.ts`) PASS, `npm run build` PASS. `scripts/runtime-overview-qa.mjs`: `6/6` vistas (`1440×900`, `768×1024`, `390×844` × claro/oscuro), `overflowCount: 0`, `h1Min: 1`, `ariaCurrentMin: 1`, `consoleErrorsCount: 0`, contraste `h1` `16.81:1` (claro) / `15.47:1` (oscuro).
- **Evidencias:** `docs/design-pilot/evidence/stitch/` y `docs/design-pilot/evidence/runtime/`.
