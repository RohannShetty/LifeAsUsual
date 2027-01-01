/**
 * Built India-edition chapter verification across all 34 rewritten chapters.
 * Replaces tests/india-rewrite.spec.ts without launching Playwright browsers.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parseHTML } from 'linkedom';

const BANNED = /\b(China|Chinese|mainland|RMB|yuan|hukou|yibao|dibao|CNY)\b/i;

const manifest = JSON.parse(fs.readFileSync(path.resolve('data/en-in/manifest.json'), 'utf8'));
const source = JSON.parse(fs.readFileSync(path.resolve('data/en/all-chapters.json'), 'utf8'));
const sourceByChapter = new Map(source.map((chapter) => [chapter.chapter, chapter]));
const rewritten = Object.entries(manifest.chapters).filter(([, meta]) => meta.status !== 'queued');

test('every rewritten India chapter builds with truthful status, tip count, and zero banned terms', () => {
  assert.equal(rewritten.length, 34, 'expected all 34 chapters to be rewritten');
  for (const [key, meta] of rewritten) {
    const chapterNumber = Number(key);
    const record = sourceByChapter.get(chapterNumber);
    assert.ok(record, `No source chapter ${chapterNumber}`);
    const htmlPath = path.resolve(
      'dist/chapters',
      `${String(chapterNumber).padStart(2, '0')}-${record.slug}`,
      'index.html'
    );
    assert.ok(fs.existsSync(htmlPath), `Missing built chapter page: ${htmlPath}`);
    const { document } = parseHTML(fs.readFileSync(htmlPath, 'utf8'));

    const notice = document.querySelector('#india-rewrite-notice');
    assert.ok(notice, `Chapter ${key} missing #india-rewrite-notice`);
    assert.equal(notice.getAttribute('data-rewrite-status'), meta.status);
    const expectedNoticeText =
      meta.status === 'draft'
        ? 'Unverified India draft'
        : meta.status === 'reviewed'
          ? 'Human-reviewed India edition'
          : 'AI-reviewed draft for India';
    assert.ok(notice.textContent?.includes(expectedNoticeText), `Chapter ${key} notice text mismatch`);

    const expectedTips = record.tips.length ?? meta.tips;
    assert.equal(document.querySelectorAll('.tip-card').length, expectedTips, `Chapter ${key} tip count`);
    assert.equal(document.querySelectorAll('.tip-card .mark-read-btn').length, expectedTips);

    if (meta.status === 'reviewed') {
      assert.equal(document.querySelectorAll('.badge-checked').length, expectedTips);
      assert.equal(document.querySelectorAll('.badge-draft').length, 0);
      assert.equal(document.querySelectorAll('.badge-human-review').length, 0);
    } else {
      assert.equal(document.querySelectorAll('.badge-draft').length, expectedTips);
      assert.equal(document.querySelectorAll('.badge-checked').length, 0);
      const awaitingHuman = meta.status === 'checked' && meta.tier === 'A' && meta.humanReview !== 'signed-off';
      assert.equal(document.querySelectorAll('.badge-human-review').length, awaitingHuman ? expectedTips : 0);
      if (meta.status === 'checked') {
        assert.ok(document.querySelector('.badge-draft')?.textContent?.includes('AI-reviewed draft'));
      }
    }

    const bodyText = document.querySelector('main')?.textContent ?? '';
    assert.doesNotMatch(bodyText, BANNED, `Chapter ${key} contains banned source term`);
  }
});
