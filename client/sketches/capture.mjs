/**
 * Saves the key frames of every sketch as PNGs (`make sketch-frames`, via scripts/sketches.sh).
 * Each shot opens one variant alone (?only=) frozen on one phase (?phase=), so a frame is the
 * same every time. `reduced` shots are taken with reduced motion on.
 *
 *   SKETCHES_URL  where the sketches are served (default http://127.0.0.1:3200/)
 *   SKETCHES_OUT  output folder (default ../docs/design/sketches/frames)
 *   SKETCHES_ONLY a prefix: only shots whose file name starts with it
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import witness from './witness/shots.mjs';
import quorum from './quorum/shots.mjs';
import timer from './timer/shots.mjs';
import walkthrough from './walkthrough/shots.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const base = process.env.SKETCHES_URL ?? 'http://127.0.0.1:3200/';
const out = process.env.SKETCHES_OUT ?? resolve(here, '../../docs/design/sketches/frames');
const onlyPrefix = process.env.SKETCHES_ONLY ?? '';

/** Every shot, in story order. Each sketch lists its own in <sketch>/shots.mjs: [file name, route, variant, phase, options]. */
const SHOTS = [['index', '', null, null], ...witness, ...quorum, ...timer, ...walkthrough];

mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
/** Visible words per frame, outside How it works and the breadcrumb: the evidence for "far fewer words". */
const words = {};
try {
  for (const [name, route, variant, phase, opts = {}] of SHOTS) {
    if (onlyPrefix && !name.startsWith(onlyPrefix)) continue;
    const context = await browser.newContext({
      viewport: { width: 760, height: 900 },
      deviceScaleFactor: 2,
      colorScheme: opts.dark ? 'dark' : 'light',
      reducedMotion: opts.reduced ? 'reduce' : 'no-preference',
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    const q = new URLSearchParams();
    if (variant) q.set('only', variant);
    if (phase) q.set('phase', phase);
    if (opts.words) q.set('words', opts.words);
    await page.goto(`${base}#/${route}${q.size ? `?${q}` : ''}`);
    await page.waitForLoadState('networkidle');
    // Frozen phases still play their entry transitions; let them settle.
    await page.waitForTimeout(opts.settle ?? 1800);
    // The stand-in screen only: the variant's header explains the approach to the owner and would give the idea away to a newcomer.
    const target = variant ? page.locator(`[data-variant="${variant}"] [data-standin]`) : page.locator('body');
    await target.screenshot({ path: join(out, `${name}.png`) });
    if (variant) {
      words[name] = await target.evaluate((el) => {
        // Rendered text only: hide How it works and the breadcrumb, read innerText, put them back.
        const hidden = [...el.querySelectorAll('details, nav')];
        const before = hidden.map((n) => n.style.display);
        hidden.forEach((n) => (n.style.display = 'none'));
        const text = el.innerText;
        hidden.forEach((n, i) => (n.style.display = before[i]));
        return text.split(/\s+/).filter((t) => /[A-Za-z0-9]/.test(t)).length;
      });
    }
    if (errors.length) throw new Error(`${name}: ${errors.join(' | ')}`);
    console.log(`saved ${name}.png`);
    await context.close();
  }
  writeFileSync(join(out, 'words.json'), JSON.stringify(words, null, 2) + '\n');
} finally {
  await browser.close();
}
