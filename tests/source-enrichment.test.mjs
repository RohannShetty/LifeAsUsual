import { test, expect } from './helpers/expect.mjs';
import fs from 'node:fs';
import { enrichmentForClaim, mergeEnrichedCandidates, mergeEnrichedRecords, } from '../src/lib/source-enrichment.ts';
test.describe('source register enrichment (pure)', () => {
    test('shipped enrichment register has valid direct URLs, sections, notification IDs, and jurisdictions', () => {
        const raw = JSON.parse(fs.readFileSync('data/source-register-enrichment.json', 'utf8'));
        expect(raw.schemaVersion).toBe(1);
        expect(raw.entries.length).toBeGreaterThan(0);
        for (const entry of raw.entries) {
            expect(entry.url.startsWith('https://')).toBe(true);
            expect(entry.section.trim().length).toBeGreaterThan(3);
            expect(entry.notificationId.trim().length).toBeGreaterThan(2);
            expect(['IN', 'INTL'].includes(entry.jurisdiction) || entry.jurisdiction.startsWith('IN-')).toBe(true);
        }
    });
    test('Google paper locators separate the abstract failure figure from Table 7 recovery outcomes', () => {
        const raw = JSON.parse(fs.readFileSync('data/source-register-enrichment.json', 'utf8'));
        const pdf = 'https://storage.googleapis.com/gweb-research2023-media/pubtools/5021.pdf';
        const initialFailure = raw.entries.find((entry) => entry.claimId === '14-1:india:118735b7:c5' && entry.url === pdf);
        const oneWeekRecovery = raw.entries.find((entry) => entry.claimId === '14-1:india:118735b7:c6' && entry.url === pdf);
        expect(initialFailure?.pdfPage).toBe(1);
        expect(initialFailure?.section).toContain('Abstract');
        expect(oneWeekRecovery?.pdfPage).toBe(10);
        expect(oneWeekRecovery?.section).toContain('Table 7');
        expect(initialFailure?.relationship).toBe('qualification-candidate');
        expect(oneWeekRecovery?.relationship).toBe('qualification-candidate');
    });
    test('full locator, jurisdiction, notes and relationship metadata survive merging onto a claim', () => {
        const contextual = {
            claimId: '14-1:india:rev:c1',
            legacyId: '14-1',
            url: 'https://example.gov.in/context',
            section: 'For Individuals',
            pdfPage: 3,
            notificationId: 'ADVISORY-1',
            jurisdiction: 'IN',
            relationship: 'contextual-only',
            notes: 'Supports the general action, not the comparative efficacy claim.'
        };
        const directCandidate = {
            ...contextual,
            url: 'https://example.gov.in/direct',
            section: 'Section 4, Table 2',
            relationship: 'direct-support-candidate',
            notes: 'Candidate locator; passage still needs verification.'
        };
        const merged = mergeEnrichedRecords([], [contextual, directCandidate]);
        expect(merged).toEqual([
            { ...contextual },
            { ...directCandidate }
        ]);
        expect(mergeEnrichedRecords(merged, [directCandidate])).toHaveLength(2);
    });
    test('contextual-only sources remain in provenance but are excluded from supporting retrieval candidates', () => {
        const contextual = {
            claimId: '14-1:india:rev:c1',
            legacyId: '14-1',
            url: 'https://cert-in.org.in/general-mfa',
            section: 'For Individuals',
            pdfPage: null,
            notificationId: 'CIAD-2026-0020',
            jurisdiction: 'IN',
            relationship: 'contextual-only',
            notes: 'General MFA guidance; does not compare prompts with SMS.'
        };
        const direct = {
            ...contextual,
            url: 'https://research.example/paper.pdf',
            section: 'Table 3',
            notificationId: 'DOI:10.1234/example',
            jurisdiction: 'INTL',
            relationship: 'unassessed'
        };
        const provenance = mergeEnrichedRecords([], [contextual, direct]);
        expect(provenance).toHaveLength(2);
        const candidates = mergeEnrichedCandidates(['https://cert-in.org.in/general-mfa', 'https://legacy.example/citation'], provenance);
        expect(candidates).toEqual([
            'https://research.example/paper.pdf',
            'https://legacy.example/citation'
        ]);
    });
    test('a URL with both contextual and direct associations remains a retrieval candidate', () => {
        const contextual = {
            claimId: '14-1:india:rev:c1',
            legacyId: '14-1',
            url: 'https://example.gov.in/shared',
            section: 'General MFA advice',
            pdfPage: null,
            notificationId: 'ADVISORY-1',
            jurisdiction: 'IN',
            relationship: 'contextual-only'
        };
        const direct = {
            ...contextual,
            section: 'Device prompt results, Table 3',
            relationship: 'direct-support-candidate'
        };
        expect(mergeEnrichedCandidates([], [contextual, direct])).toEqual([contextual.url]);
        expect(mergeEnrichedCandidates([], [contextual])).toEqual([]);
    });
    test('enrichment matches exact claimId and wildcard tip entries and prepends direct URLs without duplicates', () => {
        const raw = JSON.parse(fs.readFileSync('data/source-register-enrichment.json', 'utf8'));
        const whMatched = enrichmentForClaim(raw, '6-30:india:0580efc0:c7', '6-30');
        expect(whMatched).toHaveLength(1);
        expect(whMatched[0].notificationId).toContain('NEJMoa055218');
        const tipMatched = enrichmentForClaim(raw, '1-12:india:deadbeef:c1', '1-12');
        expect(tipMatched).toHaveLength(1);
        expect(tipMatched[0].url).toContain('who.int/news-room/fact-sheets/detail/drowning');
        const merged = mergeEnrichedCandidates(['https://www.who.int/', whMatched[0].url], whMatched);
        expect(merged[0]).toBe(whMatched[0].url);
        expect(merged).toHaveLength(2);
    });
});
