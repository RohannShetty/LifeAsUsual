/**
 * Built DOM, accessibility, layout, offline, and India product contract checks.
 * Replaces multi-browser Playwright UI specs with fast linkedom assertions over dist/.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseHTML } from 'linkedom';
import { readEditionStats } from '../src/lib/edition.ts';
import { validateLocaleRegistry } from '../src/lib/locales.ts';
import { hashTranscript, validateAudioManifest } from '../src/lib/audio-manifest.ts';

const ROOT = path.resolve('.');
const DIST = path.join(ROOT, 'dist');
const SRC = path.join(ROOT, 'src');

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

const pages = fs.existsSync(DIST)
  ? walkFiles(DIST)
      .filter((file) => file.endsWith('.html'))
      .map((file) => ({
        route: path.relative(DIST, file).replaceAll(path.sep, '/'),
        html: fs.readFileSync(file, 'utf8'),
      }))
  : [];

const pageByRoute = (route) => {
  const entry = pages.find((p) => p.route === route);
  assert.ok(entry, `Expected built page for ${route}`);
  return parseHTML(entry.html);
};

test('built pages maintain accessibility landmarks, labels, and viewport rules', () => {
  assert.ok(pages.length >= 50, `Expected built site in dist/, found ${pages.length} pages`);
  const failures = [];
  for (const { route, html } of pages) {
    const { document } = parseHTML(html);
    const viewport = document.querySelector('meta[name="viewport"]')?.getAttribute('content') ?? '';
    if (/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(\.0)?\b/i.test(viewport)) {
      failures.push(`${route}: viewport blocks zoom (${viewport})`);
    }
    for (const img of document.querySelectorAll('img')) {
      if (!img.hasAttribute('alt')) failures.push(`${route}: <img> missing alt attribute`);
    }
    for (const btn of document.querySelectorAll('button')) {
      const label = (btn.getAttribute('aria-label') || btn.getAttribute('title') || btn.textContent || '').trim();
      if (!label && btn.getAttribute('aria-hidden') !== 'true') {
        failures.push(`${route}: <button id="${btn.id}"> has no accessible name`);
      }
    }
  }
  assert.deepEqual(failures, []);
});

test('home page renders primary entry fork, quick win, recall deck, and cast greeting', () => {
  const { document } = pageByRoute('index.html');
  assert.ok(document.querySelector('h1.home-headline'), 'home page must have h1.home-headline');
  assert.ok(document.querySelector('.daily-win-panel'), 'home page must render .daily-win-panel');
  assert.ok(document.querySelector('#find'), 'home page must keep #find entry fork');
  assert.ok(document.querySelector('[data-recall-deck]'), 'home page must render [data-recall-deck]');
  assert.ok(document.querySelector('.cast-welcome-row'), 'home page must render .cast-welcome-row');
});

test('calm vs non-calm chapters enforce celebration cast and ornament rules', () => {
  const ch1 = pageByRoute('chapters/01-do-not-die-early/index.html').document;
  assert.equal(ch1.querySelector('.chapter-page-root')?.getAttribute('data-calm-chapter'), 'true');
  assert.ok(ch1.querySelector('#chapter-celebration .orn-seal'), 'calm chapter keeps completion seal');
  assert.equal(ch1.querySelectorAll('.celebration-cast').length, 0, 'calm chapter suppresses cast');

  const ch2 = pageByRoute('chapters/02-do-not-die-slowly/index.html').document;
  assert.equal(ch2.querySelector('.chapter-page-root')?.getAttribute('data-calm-chapter'), 'false');
  assert.equal(ch2.querySelectorAll('#chapter-celebration .celebration-cast').length, 1);
  assert.equal(ch2.querySelectorAll('#chapter-celebration .orn-seal').length, 1);
  assert.ok(ch2.querySelectorAll('.tip-card').length > 10);

  const ornamentCss = fs.readFileSync(path.join(SRC, 'styles', 'ornament.css'), 'utf8');
  assert.match(ornamentCss, /prefers-reduced-motion/);
  const readingMap = fs.readFileSync(path.join(SRC, 'components', 'ReadingMap.astro'), 'utf8');
  assert.match(readingMap, /min-width:\s*44px/);
  assert.match(readingMap, /min-height:\s*44px/);
});

test('explore page includes all edition tips, polite live status, and quick filters', () => {
  const edition = readEditionStats();
  const { document } = pageByRoute('explore/index.html');
  assert.equal(document.querySelectorAll('.explore-tip-item').length, edition.totalTips);
  const count = document.querySelector('#results-count');
  assert.equal(count?.getAttribute('role'), 'status');
  assert.equal(count?.getAttribute('aria-live'), 'polite');
  assert.ok(count?.textContent?.includes(`${edition.totalTips} of ${edition.totalTips} tips`));
  for (const quick of ['all', 'best', 'free', 'quick']) {
    assert.ok(document.querySelector(`.quick-chip[data-quick="${quick}"]`), `missing quick chip ${quick}`);
  }
});

test('cyber-fraud help, checklists, corrections, and india status pages keep honest disclosures', () => {
  const help = pageByRoute('help/report-financial-cyber-fraud/index.html').document;
  assert.ok(help.querySelector('a[href="tel:1930"]'));
  assert.ok(help.querySelector('a[href="https://cybercrime.gov.in/"]'));
  assert.ok(help.querySelector('main')?.textContent?.includes('editorial self-review'));

  const checklists = pageByRoute('checklists/index.html').document;
  assert.match(checklists.querySelector('main')?.textContent ?? '', /No checklists are published yet/i);

  const corrections = pageByRoute('corrections/index.html').document;
  assert.ok(corrections.querySelector('main')?.textContent?.includes('112'));
  assert.ok(corrections.querySelector('main')?.textContent?.includes('1930'));

  const india = pageByRoute('india/index.html').document;
  const mh = india.querySelector('[data-jurisdiction="IN-MH"]');
  assert.ok(mh?.textContent?.includes('Maharashtra'));
  assert.ok(mh?.textContent?.includes('Pilot draft'));
  assert.equal(mh?.textContent?.includes('Verified'), false);
  assert.equal(india.querySelector('[data-locale-pilot="en-IN"] [data-locale-review]')?.textContent?.trim(), 'Active pilot');
  assert.equal(india.querySelector('[data-locale-pilot="hi-IN"] [data-locale-review]')?.textContent?.trim(), 'Unreviewed draft');
  assert.equal(india.querySelector('[data-locale-pilot="mr-IN"] [data-locale-review]')?.textContent?.trim(), 'Unreviewed draft');
});

test('offline page blocks unreviewed packs and exposes stale warnings honestly', () => {
  const { document } = pageByRoute('offline/index.html');
  const fraud = document.querySelector('[data-pack="cyber-fraud-help"]');
  assert.ok(fraud?.textContent?.includes('content revision 2026-11-17'));
  assert.ok(fraud?.querySelector('[data-self-review-note]')?.textContent?.includes('owner self-review only'));
  assert.match(fraud?.querySelector('[data-ineligible-notice]')?.textContent ?? '', /independent qualified review/);
  assert.equal(fraud?.querySelectorAll('[data-pack-download]').length, 0);

  const draft = document.querySelector('[data-pack="travel-preparation"]');
  assert.match(draft?.querySelector('[data-ineligible-notice]')?.textContent ?? '', /Awaiting human review/);
  assert.equal(draft?.querySelectorAll('[data-pack-download]').length, 0);

  const stale = document.querySelector('[data-pack="checklists-shell"] [data-stale-warning]');
  assert.match(stale?.textContent ?? '', /out of date/);
  assert.equal(document.querySelectorAll('[data-pack="checklists-shell"] [data-pack-download]').length, 0);
});

test('web app manifest and service worker exist in build output', () => {
  const manifestRaw = fs.readFileSync(path.join(DIST, 'manifest.webmanifest'), 'utf8');
  const manifest = JSON.parse(manifestRaw);
  assert.equal(manifest.name, 'How to Live Better');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
  assert.ok(fs.existsSync(path.join(DIST, 'sw.js')), 'dist/sw.js must be emitted');
});

test('locale registry and audio manifest validate cleanly and reject tampered inputs', () => {
  const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/locales/ui-strings.json'), 'utf8'));
  assert.deepEqual(validateLocaleRegistry(raw), []);

  const broken = structuredClone(raw);
  broken.locales['hi-IN'].strings.emergencyBanner = 'Call 100';
  const errors = validateLocaleRegistry(broken);
  assert.ok(errors.some((e) => e.includes('Devanagari')));
  assert.ok(errors.some((e) => e.includes('112')));

  const shippedAudio = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/india-audio.json'), 'utf8'));
  assert.deepEqual(validateAudioManifest(shippedAudio), []);

  const transcript = 'Call 1930 immediately if you lose money to UPI fraud in India.';
  const tampered = {
    schemaVersion: 1,
    tracks: [
      {
        id: 'fraud-en-in-1',
        lessonId: 'india-fraud-report-v1',
        lessonRevision: '2026-11-17',
        locale: 'en-IN',
        audioPath: 'audio/fraud-en-in-1.mp3',
        durationSeconds: 45,
        transcriptText: transcript,
        transcriptHash: '0'.repeat(64),
        pronunciationNotes: 'Read 1930 digit by digit.',
        reviewedBy: 'Independent Reviewer',
        reviewedAt: '2026-12-01',
        independent: true,
      },
    ],
  };
  assert.ok(hashTranscript(transcript).length === 64);
  assert.ok(validateAudioManifest(tampered).join(' ').includes('transcriptHash mismatch'));
});

test('reader CSS enforces reduced motion, forced colors, and opaque transparency fallback', () => {
  const glass = fs.readFileSync(path.join(SRC, 'styles', 'glass.css'), 'utf8');
  const ui = fs.readFileSync(path.join(SRC, 'styles', 'ui.css'), 'utf8');
  assert.match(glass, /prefers-reduced-transparency:\s*reduce/);
  assert.match(glass, /prefers-reduced-motion:\s*reduce/);
  assert.match(ui, /forced-colors:\s*active/);
});
