// Plays chapter 1 from the title to the ending with the right answers, at PC and
// phone widths, and screenshots every screen into shots/ch1/. Then plays it once
// more at PC width with every gate decision flipped, since later lines depend on
// earlier decisions. Fails on page errors, or on a line that assumes the other path.
// Usage: npm run build && npm run walk
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const PORT = 4175;
const BASE = `http://localhost:${PORT}/meikai-no-monban/`;
const ANSWERS = ['name', 'g.came_from', 'came_from'];
const RIGHT = ['p', 'd', 'd', 'p', 'd', 'p'];
const FLIP = RIGHT.map(k => (k === 'p' ? 'd' : 'p'));
// Text that must not appear on the flipped path: each assumes a decision it reverses.
const FLIP_BANNED = ['21時に入った', '忘れ物', '門で追い返された', '菓子だけでは門を抜けられぬ'];
const RUNS = [
  { label: 'pc', viewport: { width: 1280, height: 800 }, decisions: RIGHT },
  { label: 'phone', viewport: { width: 390, height: 844 }, decisions: RIGHT },
  { label: 'flip', viewport: { width: 1280, height: 800 }, decisions: FLIP },
];

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
let failed = false;
try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(BASE)).ok) break; } catch { /* not up yet */ }
    await new Promise(r => setTimeout(r, 200));
  }
  mkdirSync('shots/ch1', { recursive: true });
  const browser = await chromium.launch();
  for (const { label, viewport, decisions: DECISIONS } of RUNS) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const seen = [];
    const read = async () => { seen.push(await page.innerText('body')); };
    let n = 0;
    const shot = async name => {
      await page.waitForTimeout(300);
      await page.screenshot({ path: `shots/ch1/${label}-${String(n++).padStart(2, '0')}-${name}.png`, fullPage: true });
    };
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await shot('title');
    await page.click('#ch1'); await shot('intro');
    await page.click('#go');
    for (let i = 0; i < DECISIONS.length; i++) {
      for (const k of ['1', '2', '3']) { await page.keyboard.press(k); await page.waitForTimeout(50); }
      await shot(`visitor${i + 1}`); await read();
      await page.keyboard.press(DECISIONS[i]);
      await shot(`visitor${i + 1}-result`); await read();
      await page.click('#next');
    }
    await shot('report');
    await page.click('#go');
    for (let t = 0; t < ANSWERS.length; t++) {
      await page.waitForSelector('#q');
      const start = await page.inputValue('#q');
      await page.fill('#q', start.replace('＿＿＿', ANSWERS[t]));
      await page.click('#run');
      if (await page.$('.pick')) await page.click('.pick[data-n="テオ"]');
      await page.waitForSelector('#tnext', { timeout: 3000 });
      await shot(`sql${t + 1}`);
      await page.click('#tnext');
    }
    await page.click('#who button[data-v="テオ"]');
    await page.click('#how button[data-v="菓子と合言葉の両方を手に入れた"]');
    await page.click('#answer');
    await shot('quiz'); await read();
    await page.click('#go');
    await shot('ending'); await read();
    const bones = await page.getAttribute('.bones', 'aria-label');
    const banned = DECISIONS === FLIP ? FLIP_BANNED.filter(w => seen.some(t => t.includes(w))) : [];
    console.log(`${label}: bones ${bones}, errors: ${errors.length ? errors.join(' | ') : 'none'}${banned.length ? `, wrong-path lines: ${banned.join('、')}` : ''}`);
    if (errors.length || banned.length || (DECISIONS === RIGHT && bones !== '5本')) failed = true;
    await page.close();
  }
  await browser.close();
} catch (e) {
  console.error(e); failed = true;
} finally {
  server.kill();
  process.exitCode = failed ? 1 : 0;
}
