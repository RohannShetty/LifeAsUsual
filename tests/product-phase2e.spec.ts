import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import { validateLocaleRegistry, type UiStringsRegistry } from '../src/lib/locales';
import { hashTranscript, validateAudioManifest } from '../src/lib/audio-manifest';

test.describe('Phase 2E India-first product foundations', () => {
  test('Hindi and Marathi locale foundations pass parity, script, and emergency-number checks', () => {
    const raw = JSON.parse(fs.readFileSync('data/locales/ui-strings.json', 'utf8')) as UiStringsRegistry;
    expect(validateLocaleRegistry(raw)).toEqual([]);

    const broken = structuredClone(raw);
    broken.locales['hi-IN'].strings.emergencyBanner = 'Call 100';
    const errors = validateLocaleRegistry(broken);
    expect(errors.some((e) => e.includes('Devanagari'))).toBe(true);
    expect(errors.some((e) => e.includes('112'))).toBe(true);
  });

  test('audio manifest binds tracks to exact lesson revisions and SHA-256 transcript hashes', () => {
    const shipped = JSON.parse(fs.readFileSync('data/india-audio.json', 'utf8'));
    expect(validateAudioManifest(shipped)).toEqual([]);

    const transcript = 'Call 1930 immediately if you lose money to UPI fraud in India.';
    const valid = {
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
          transcriptHash: hashTranscript(transcript),
          pronunciationNotes: 'Read 1930 digit by digit.',
          reviewedBy: 'Independent Reviewer',
          reviewedAt: '2026-12-01',
          independent: true
        }
      ]
    };
    const revs = new Map([['india-fraud-report-v1', '2026-11-17']]);
    expect(validateAudioManifest(valid, revs)).toEqual([]);

    const staleRevs = new Map([['india-fraud-report-v1', '2026-12-01']]);
    expect(validateAudioManifest(valid, staleRevs).join(' ')).toContain('stale');

    const tampered = structuredClone(valid);
    tampered.tracks[0].transcriptHash = '0'.repeat(64);
    expect(validateAudioManifest(tampered, revs).join(' ')).toContain('transcriptHash mismatch');
  });

  test('India page displays Maharashtra pilot draft, hi-IN/mr-IN pilots, and passes Axe accessibility', async ({ page }) => {
    await page.goto('/india/');
    const mh = page.locator('[data-jurisdiction="IN-MH"]');
    await expect(mh).toContainText('Maharashtra');
    await expect(mh).toContainText('Pilot draft');
    await expect(mh).not.toContainText('Verified');

    await expect(page.locator('[data-locale-pilot="en-IN"]')).toContainText('112');
    await expect(page.locator('[data-locale-pilot="hi-IN"]')).toContainText('112');
    await expect(page.locator('[data-locale-pilot="mr-IN"]')).toContainText('1930');

    await expect(page.locator('[data-locale-pilot="en-IN"] [data-locale-review]')).toHaveText('Active pilot');
    await expect(page.locator('[data-locale-pilot="hi-IN"] [data-locale-review]')).toHaveText('Unreviewed draft');
    await expect(page.locator('[data-locale-pilot="mr-IN"] [data-locale-review]')).toHaveText('Unreviewed draft');
    await expect(page.locator('[data-locale-pilot="hi-IN"] [data-locale-review]')).not.toHaveText('Foundation');

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });

  test('Checklists page keeps keyboard accessibility and honest empty state', async ({ page }) => {
    await page.goto('/checklists/');
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page.locator('main')).toContainText(/No checklists|not.*approved|empty/i);
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
  });
});
