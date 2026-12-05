// Takes PC and phone screenshots of the built site, served by `vite preview`.
// Usage: npm run build && npm run shots   (writes PNGs into shots/)
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const PORT = 4173;
const BASE = `http://localhost:${PORT}/meikai-no-monban/`;
const PAGES = [['top', ''], ['trial', 'trial/']];
const SIZES = [['pc', { width: 1280, height: 800 }], ['phone', { width: 390, height: 844 }]];

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(BASE)).ok) break; } catch { /* not up yet */ }
    await new Promise(r => setTimeout(r, 200));
  }
  mkdirSync('shots', { recursive: true });
  const browser = await chromium.launch();
  let failed = false;
  for (const [name, path] of PAGES) {
    for (const [label, viewport] of SIZES) {
      const page = await browser.newPage({ viewport });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      const res = await page.goto(BASE + path, { waitUntil: 'networkidle' });
      await page.screenshot({ path: `shots/${name}-${label}.png`, fullPage: true });
      const status = res ? res.status() : 0;
      console.log(`${name}-${label}: HTTP ${status}${errors.length ? ' errors: ' + errors.join(' | ') : ''}`);
      if (status !== 200 || errors.length) failed = true;
      await page.close();
    }
  }
  await browser.close();
  process.exitCode = failed ? 1 : 0;
} finally {
  server.kill();
}
