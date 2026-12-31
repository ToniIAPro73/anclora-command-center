/**
 * Reproducible runtime visual + basic a11y audit for Command Center Overview (/).
 * Runs against local `vite preview --port 4173`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/toni/workspace/anclora/anclora-impulso/node_modules/@playwright/test');

const BASE_URL = process.env.QA_BASE_URL ?? 'http://127.0.0.1:4173';
const OUT_DIR = path.resolve(process.cwd(), 'docs/design-pilot/evidence/runtime');
fs.mkdirSync(OUT_DIR, { recursive: true });

const matrix = [
  { w: 1440, h: 900 },
  { w: 768, h: 1024 },
  { w: 390, h: 844 },
];

const results = [];
const consoleErrors = [];
const browser = await chromium.launch({ headless: true });

try {
  for (const theme of ['light', 'dark']) {
    for (const vp of matrix) {
      const context = await browser.newContext({ viewport: { width: vp.w, height: vp.h } });
      const page = await context.newPage();
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push({ theme, vp: `${vp.w}x${vp.h}`, text: msg.text() });
      });
      await page.addInitScript((t) => {
        localStorage.setItem('anclora-command-center-theme', t);
      }, theme);
      await page.goto(BASE_URL, { waitUntil: 'networkidle' });
      await page.waitForTimeout(300);

      const file = `cc-overview-${theme}-${vp.w}x${vp.h}.png`;
      await page.screenshot({ path: path.join(OUT_DIR, file), fullPage: false });

      const m = await page.evaluate(() => ({
        theme: document.documentElement.getAttribute('data-theme'),
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        h1: document.querySelectorAll('h1').length,
        ariaCurrent: document.querySelectorAll('[aria-current="page"]').length,
        navAria: Array.from(document.querySelectorAll('nav')).map((n) => n.getAttribute('aria-label')),
      }));
      results.push({ file, viewport: `${vp.w}x${vp.h}`, ...m });
      await context.close();
    }
  }
} finally {
  await browser.close();
}

fs.writeFileSync(path.join(OUT_DIR, 'runtime-audit-results.json'), JSON.stringify({ results, consoleErrors }, null, 2));
console.log(JSON.stringify({
  views: results.length,
  overflowCount: results.filter((r) => r.overflow).length,
  h1Min: Math.min(...results.map((r) => r.h1)),
  ariaCurrentMin: Math.min(...results.map((r) => r.ariaCurrent)),
  consoleErrorsCount: consoleErrors.length,
}, null, 2));
