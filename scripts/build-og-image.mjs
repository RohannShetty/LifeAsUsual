#!/usr/bin/env node
/**
 * Render the 1200x630 social share card from the site's own type and palette.
 *
 * The card is a committed binary (public/og/og-default.png) because the Pages
 * build has no browser. Rerun this script after a type or palette change:
 *
 *   node scripts/build-og-image.mjs
 *
 * It reads the self-hosted Literata and Mukta files, so no network is used.
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('.');
const out = path.join(root, 'public/og/og-default.png');
const font = (name) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(root, 'public/fonts', name)).toString('base64');

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face { font-family: 'Literata'; font-weight: 400 900; src: url('${font('literata-regular.woff2')}') format('woff2'); }
  @font-face { font-family: 'Mukta'; font-weight: 400; src: url('${font('mukta-400.woff2')}') format('woff2'); }
  @font-face { font-family: 'Mukta'; font-weight: 700; src: url('${font('mukta-700.woff2')}') format('woff2'); }
  * { margin: 0; box-sizing: border-box; }
  body { width: 1200px; height: 630px; background: #0A1230; color: #EFF2F4; display: flex; }
  .frame { position: absolute; inset: 40px; border: 1px solid rgba(196,150,72,0.55); }
  .inner { position: relative; padding: 96px 104px; display: flex; flex-direction: column; justify-content: space-between; width: 100%; }
  .eyebrow { font-family: 'Mukta'; font-weight: 700; font-size: 20px; letter-spacing: 0.16em; text-transform: uppercase; color: #C49648; }
  h1 { font-family: 'Literata'; font-weight: 600; font-size: 92px; line-height: 1.04; letter-spacing: -0.02em; max-width: 900px; }
  p { font-family: 'Literata'; font-size: 30px; line-height: 1.4; color: #B9C2D6; max-width: 760px; }
  .foot { font-family: 'Mukta'; font-weight: 400; font-size: 22px; color: #8E99B5; letter-spacing: 0.02em; }
</style></head><body>
  <div class="frame"></div>
  <div class="inner">
    <div class="eyebrow">India edition</div>
    <div>
      <h1>How To Live Better</h1>
      <p>An evidence-informed life guide. Spoken plainly. Sources shown.</p>
    </div>
    <div class="foot">rohannshetty.github.io/LifeAsUsual</div>
  </div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
fs.mkdirSync(path.dirname(out), { recursive: true });
await page.screenshot({ path: out, type: 'png' });
await browser.close();
console.log('wrote ' + path.relative(root, out) + ' (' + fs.statSync(out).size + ' bytes)');
