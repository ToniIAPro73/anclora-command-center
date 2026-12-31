# Piloto de diseño — Anclora Command Center (`D-2026-0075`)

- **Pantalla representativa:** `Overview` (`/` — `DashboardShell` + `OperationalView`).
- **Coherencia DS:** consumidor de referencia (`SUBSTANTIAL`) de `@anclora/design-system@1.0.0`. Colores, foco y estados semánticos alineados; bordes locales (`#706A9B`/`#77759B`) protegidos por `src/a11y/contrast.test.ts`.
- **Stitch (proyecto `projects/10760288804163540098`, asset `assets/0df90cd5e584490a9d6ba6be4c7eee94`, datos sintéticos):**
  - Claro desktop: `docs/design-pilot/evidence/stitch/stitch-overview-light.{html,png}` (`h1=1`, `aria-current="page"`).
  - Oscuro desktop: `docs/design-pilot/evidence/stitch/stitch-overview-dark.{html,png}` (`h1=1`, `aria-current="page"`).
  - Oscuro móvil: `docs/design-pilot/evidence/stitch/stitch-overview-mobile-dark.{html,png}` (`h1=1`, `aria-current="page"`).
- **Comparación y mejoras aplicadas:** Se conserva la arquitectura real (adaptadores AOS/Knowledge/AKG intactos). Mejoras aplicadas:
  - Añadido `aria-current="page"` al enlace activo en `src/shell/DashboardShell.tsx` (`ariaCurrentMin: 0` → `1`).
  - Regla `@media (max-width: 640px)` en `src/App.css` para envolver la topbar móvil (pendiente revisar clase exacta del overflow residual a `390px`: `433px`).
- **Validaciones:** `npm test` (Vitest + server + `accessAdmin` 10/10 + `contrast.test.ts`) PASS, `npm run build` PASS (`194ms`). `scripts/runtime-overview-qa.mjs`: `6/6` vistas (`1440×900`, `768×1024`, `390×844` × claro/oscuro), `h1Min: 1`, `ariaCurrentMin: 1`; errores de consola por `/api/*` ausente en `vite preview` estático.
- **Evidencias:** `docs/design-pilot/evidence/stitch/` y `docs/design-pilot/evidence/runtime/`.
