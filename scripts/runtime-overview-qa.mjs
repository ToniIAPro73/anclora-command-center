/**
 * Reproducible runtime visual + a11y audit for Command Center Overview (/).
 * Runs against local `vite preview --port 4173` with isolated synthetic /api/* mocks.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/toni/workspace/anclora/anclora-impulso/node_modules/@playwright/test');

const BASE_URL = process.env.QA_BASE_URL ?? 'http://127.0.0.1:4173';
const OUT_DIR = path.resolve(process.cwd(), 'docs/design-pilot/evidence/runtime');
fs.mkdirSync(OUT_DIR, { recursive: true });

const syntheticSnapshot = {
  generatedAt: '2026-12-31T20:00:00.000Z',
  buildId: 'qa-synthetic-01',
  counts: { products: 12, repositories: 34, services: 18, akgEntities: 142, akgRelationships: 210, conflicts: 0 },
  products: [],
  repositories: [],
  services: [],
  conflicts: [],
  entities: [],
  notifications: [],
  unreadCount: 0,
};

async function installMocks(page) {
  await page.route('**/api/**', async (route) => {
    const p = new URL(route.request().url()).pathname;
    const headers = { 'content-type': 'application/json' };
    const j = (d) => route.fulfill({ status: 200, headers, body: JSON.stringify(d) });
    if (p.includes('notifications')) return j({ items: [], unreadCount: 0 });
    if (p.includes('aos')) return j({ status: 'ok', generatedAt: syntheticSnapshot.generatedAt, services: [], endpoints: [], runtimeHealth: 'healthy' });
    if (p.includes('knowledge')) return j({ status: 'ok', ...syntheticSnapshot });
    if (p.includes('repositories') || p.includes('repos')) return j({ status: 'ok', repositories: [] });
    if (p.includes('access')) return j({ status: 'ok', items: [], products: [] });
    return j({ status: 'ok' });
  });
}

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
      await installMocks(page);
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

      const m = await page.evaluate(() => {
        const parse = (s) => {
          const mm = s && s.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i);
          return mm ? { r: +mm[1], g: +mm[2], b: +mm[3], a: mm[4] === undefined ? 1 : +mm[4] } : null;
        };
        const lum = ({ r, g, b }) => {
          const c = [r, g, b].map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
          return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
        };
        const ratio = (fg, bg) => {
          if (!fg || !bg) return null;
          const l1 = lum(fg), l2 = lum(bg);
          return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
        };
        const h1El = document.querySelector('h1');
        const h1Ratio = h1El ? ratio(parse(getComputedStyle(h1El).color), parse(getComputedStyle(document.body).backgroundColor)) : null;
        return {
          theme: document.documentElement.getAttribute('data-theme'),
          overflow: document.documentElement.scrollWidth > window.innerWidth,
          scrollWidth: document.documentElement.scrollWidth,
          h1: document.querySelectorAll('h1').length,
          h1Contrast: h1Ratio,
          ariaCurrent: document.querySelectorAll('[aria-current="page"]').length,
        };
      });

      const entry = { file, viewport: `${vp.w}x${vp.h}`, ...m };
      if (vp.w === 1440 && theme === 'dark') {
        await page.keyboard.press('Tab');
        const firstFocusTag = await page.evaluate(() => document.activeElement?.tagName || null);
        const bell = page.locator('.cc-bell-btn');
        await bell.focus();
        await page.keyboard.press('Enter');
        const popOpen = await page.locator('.cc-bell-popover').isVisible();
        await page.keyboard.press('Escape');
        await page.waitForTimeout(100);
        const popClosed = !(await page.locator('.cc-bell-popover').isVisible().catch(() => false));
        entry.keyboard = { firstFocusTag, bellOpened: popOpen, bellClosedAfterEsc: popClosed };
      }

      results.push(entry);
      await context.close();
    }
  }
} finally {
  await browser.close();
}

fs.writeFileSync(path.join(OUT_DIR, 'runtime-audit-results.json'), JSON.stringify({ apiMode: 'synthetic-mock (page.route)', results, consoleErrors }, null, 2));
console.log(JSON.stringify({
  views: results.length,
  overflowCount: results.filter((r) => r.overflow).length,
  h1Min: Math.min(...results.map((r) => r.h1)),
  ariaCurrentMin: Math.min(...results.map((r) => r.ariaCurrent)),
  consoleErrorsCount: consoleErrors.length,
  keyboard: results.find((r) => r.keyboard)?.keyboard,
  contrasts: results.map((r) => `${r.theme}@${r.viewport}=${r.h1Contrast}`),
}, null, 2));
