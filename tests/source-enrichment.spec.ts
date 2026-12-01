import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import {
  enrichmentForClaim,
  mergeEnrichedCandidates,
  type SourceEnrichmentRegister,
} from '../src/lib/source-enrichment';

test.describe('source register enrichment (pure)', () => {
  test('shipped enrichment register has valid direct URLs, sections, notification IDs, and jurisdictions', () => {
    const raw = JSON.parse(
      fs.readFileSync('data/source-register-enrichment.json', 'utf8')
    ) as SourceEnrichmentRegister;
    expect(raw.schemaVersion).toBe(1);
    expect(raw.entries.length).toBeGreaterThan(0);
    for (const entry of raw.entries) {
      expect(entry.url.startsWith('https://')).toBe(true);
      expect(entry.section.trim().length).toBeGreaterThan(3);
      expect(entry.notificationId.trim().length).toBeGreaterThan(2);
      expect(['IN', 'INTL'].includes(entry.jurisdiction) || entry.jurisdiction.startsWith('IN-')).toBe(true);
    }
  });

  test('enrichment matches exact claimId and wildcard tip entries and prepends direct URLs without duplicates', () => {
    const raw = JSON.parse(
      fs.readFileSync('data/source-register-enrichment.json', 'utf8')
    ) as SourceEnrichmentRegister;
    const whMatched = enrichmentForClaim(raw, '6-30:india:0580efc0:c7', '6-30');
    expect(whMatched).toHaveLength(1);
    expect(whMatched[0].notificationId).toContain('NEJMoa055218');

    const tipMatched = enrichmentForClaim(raw, '1-12:india:deadbeef:c1', '1-12');
    expect(tipMatched).toHaveLength(1);
    expect(tipMatched[0].url).toContain('who.int/news-room/fact-sheets/detail/drowning');

    const merged = mergeEnrichedCandidates(
      ['https://www.who.int/', whMatched[0].url],
      whMatched
    );
    expect(merged[0]).toBe(whMatched[0].url);
    expect(merged).toHaveLength(2);
  });
});
