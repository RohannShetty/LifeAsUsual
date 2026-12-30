import { test, expect } from './helpers/expect.mjs';
import fs from 'node:fs';
import { deriveGuideOfflineTrust } from '../src/lib/guide-offline-trust.ts';
import { DEFAULT_STALE_AFTER_DAYS, evaluatePackEligibility, formatBytes, offlinePackViews, packAgeDays, packCacheName, readOfflinePacks } from '../src/lib/offline-packs.ts';
const shipped = () => JSON.parse(fs.readFileSync('data/offline-packs.json', 'utf8'));
const pack = (overrides = {}) => ({
    id: 'synthetic-pack',
    title: 'Synthetic pack',
    locale: 'en-IN',
    state: 'ai-reviewed-draft',
    contentRevision: '2026-11-28',
    verifiedDate: '2026-11-28',
    urls: ['chapters/21-travel-and-abroad-safety/', 'offline/'],
    ...overrides
});
const trust = {
    eligibleHelpRoutes: new Set(['/help/report-financial-cyber-fraud/']),
    ownerSelfReviewHelpRoutes: new Set(['/help/report-financial-cyber-fraud/']),
    specialistReviewRequiredHelpRoutes: new Set(['/help/report-financial-cyber-fraud/']),
    reviewedGuideRoutes: new Set(['/guides/reviewed-guide/']),
    specialistReviewRequiredGuideRoutes: new Set(),
    approvedChecklistCount: 0
};
function guideLesson(risk, independent) {
    const claimId = 'guide-claim-1';
    return {
        id: 'guide-fixture',
        revision: 'rev-1',
        title: 'Guide fixture',
        origin: 'india-original',
        reviewStatus: 'human-reviewed',
        claims: [{
                id: claimId,
                text: 'Use a unique password for every account.',
                risk,
                jurisdiction: 'IN',
                sourceIds: ['cert-in']
            }],
        evidence: [{
                id: 'cert-in',
                title: 'CERT-In guidance',
                publisher: 'CERT-In',
                url: 'https://www.cert-in.org.in/',
                locator: 'Safe Browsing, best practice 1',
                checkedAt: '2026-12-01',
                jurisdiction: 'IN',
                assessment: 'supports'
            }],
        verification: [{
                reviewer: independent ? 'Qualified reviewer' : 'Site owner',
                method: independent ? 'qualified-human' : 'owner-self-review',
                reviewedAt: '2026-12-01',
                lessonRevision: 'rev-1',
                claimIds: [claimId],
                verdict: 'pass',
                reportPath: 'reports/guide-review.md'
            }],
        humanApproval: {
            name: independent ? 'Qualified reviewer' : 'Site owner',
            qualification: independent ? 'Qualified cybersecurity professional' : 'Site owner, not a licensed professional',
            scope: 'Guide fixture, revision rev-1',
            approvedAt: '2026-12-01',
            independent,
            ...(independent ? {} : { limitation: 'Editorial self-review only; not independent professional review.' })
        }
    };
}
test.describe('offline guide trust requires a canonical publication record', () => {
    const route = '/guides/guide-fixture/';
    const policy = [{ route, state: 'reviewed' }];
    const guidePack = () => readOfflinePacks({
        packs: [pack({ id: 'guide-pack', state: 'human-reviewed', urls: ['guides/guide-fixture/', 'offline/'] })]
    }).packs[0];
    test('a static reviewed policy flag without exactly one canonical publication record fails closed', () => {
        const absent = deriveGuideOfflineTrust(policy, []);
        expect(absent.reviewedGuideRoutes.has(route)).toBe(false);
        expect(evaluatePackEligibility(guidePack(), {
            eligibleHelpRoutes: new Set(),
            reviewedGuideRoutes: absent.reviewedGuideRoutes,
            specialistReviewRequiredHelpRoutes: new Set(),
            specialistReviewRequiredGuideRoutes: absent.specialistReviewRequiredGuideRoutes,
            approvedChecklistCount: 0
        }).eligibility).toBe('awaiting-review');
        const duplicate = deriveGuideOfflineTrust(policy, [
            { route, lesson: guideLesson('low', false) },
            { route, lesson: guideLesson('low', false) }
        ]);
        expect(duplicate.reviewedGuideRoutes.has(route)).toBe(false);
    });
    test('an owner-self-reviewed high-risk canonical guide remains held for qualified review', () => {
        const derived = deriveGuideOfflineTrust(policy, [{ route, lesson: guideLesson('high', false) }]);
        expect(derived.reviewedGuideRoutes.has(route)).toBe(true);
        expect(derived.specialistReviewRequiredGuideRoutes.has(route)).toBe(true);
        const result = evaluatePackEligibility(guidePack(), {
            eligibleHelpRoutes: new Set(),
            reviewedGuideRoutes: derived.reviewedGuideRoutes,
            specialistReviewRequiredHelpRoutes: new Set(),
            specialistReviewRequiredGuideRoutes: derived.specialistReviewRequiredGuideRoutes,
            approvedChecklistCount: 0
        });
        expect(result.eligibility).toBe('awaiting-review');
        expect(result.reason).toMatch(/independent qualified review/);
    });
    test('a qualified current-revision review covering high-risk claims permits a reviewed guide pack', () => {
        const derived = deriveGuideOfflineTrust(policy, [{ route, lesson: guideLesson('high', true) }]);
        expect(derived.reviewedGuideRoutes.has(route)).toBe(true);
        expect(derived.specialistReviewRequiredGuideRoutes.has(route)).toBe(false);
        const result = evaluatePackEligibility(guidePack(), {
            eligibleHelpRoutes: new Set(),
            reviewedGuideRoutes: derived.reviewedGuideRoutes,
            specialistReviewRequiredHelpRoutes: new Set(),
            specialistReviewRequiredGuideRoutes: derived.specialistReviewRequiredGuideRoutes,
            approvedChecklistCount: 0
        });
        expect(result.eligibility).toBe('eligible');
    });
    test('a low-risk owner-self-reviewed canonical guide may pass the specialist-only gate', () => {
        const derived = deriveGuideOfflineTrust(policy, [{ route, lesson: guideLesson('low', false) }]);
        expect(derived.reviewedGuideRoutes.has(route)).toBe(true);
        expect(derived.specialistReviewRequiredGuideRoutes.has(route)).toBe(false);
        const result = evaluatePackEligibility(guidePack(), {
            eligibleHelpRoutes: new Set(),
            reviewedGuideRoutes: derived.reviewedGuideRoutes,
            specialistReviewRequiredHelpRoutes: new Set(),
            specialistReviewRequiredGuideRoutes: derived.specialistReviewRequiredGuideRoutes,
            approvedChecklistCount: 0
        });
        expect(result.eligibility).toBe('eligible');
    });
});
test.describe('offline pack manifest (pure)', () => {
    test('the shipped manifest lists three valid packs with base-relative routes', () => {
        const manifest = readOfflinePacks(shipped());
        expect(manifest.packs.map((entry) => entry.id)).toEqual([
            'cyber-fraud-help',
            'travel-preparation',
            'checklists-shell'
        ]);
        expect(manifest.staleAfterDays).toBe(DEFAULT_STALE_AFTER_DAYS);
        for (const entry of manifest.packs) {
            expect(entry.urls.length).toBeGreaterThan(0);
            for (const url of entry.urls)
                expect(url.startsWith('/')).toBe(false);
        }
    });
    test('a pack whose routes escape the site base is dropped instead of half-downloaded', () => {
        const bad = [
            pack({ id: 'absolute', urls: ['/chapters/21-travel-and-abroad-safety/'] }),
            pack({ id: 'external', urls: ['https://example.org/page/'] }),
            pack({ id: 'traversal', urls: ['../elsewhere/'] }),
            pack({ id: 'empty', urls: [] }),
            pack({ id: 'Bad Id' })
        ];
        expect(readOfflinePacks({ packs: bad }).packs).toEqual([]);
        expect(readOfflinePacks({ packs: [pack(), ...bad] }).packs.map((entry) => entry.id)).toEqual([
            'synthetic-pack'
        ]);
    });
    test('unknown review states and malformed dates are rejected', () => {
        expect(readOfflinePacks({ packs: [pack({ state: 'reviewed-ish' })] }).packs).toEqual([]);
        expect(readOfflinePacks({ packs: [pack({ verifiedDate: '28-11-2026' })] }).packs).toEqual([]);
        expect(readOfflinePacks({ packs: [pack({ verifiedDate: '2026-02-31' })] }).packs).toEqual([]);
        expect(readOfflinePacks({ packs: [pack({ contentRevision: '  ' })] }).packs).toEqual([]);
    });
    test('duplicate ids keep the first pack and a malformed manifest yields none', () => {
        const packs = readOfflinePacks({ packs: [pack(), pack({ title: 'Duplicate' })] }).packs;
        expect(packs).toHaveLength(1);
        expect(packs[0].title).toBe('Synthetic pack');
        expect(readOfflinePacks(null).packs).toEqual([]);
        expect(readOfflinePacks('nope').packs).toEqual([]);
        expect(readOfflinePacks({ packs: {} }).packs).toEqual([]);
    });
    test('pack age is whole days and the stale flag switches exactly at the threshold', () => {
        const now = new Date('2026-12-01T10:00:00.000Z');
        expect(packAgeDays('2026-12-01', now)).toBe(0);
        expect(packAgeDays('2026-11-28', now)).toBe(3);
        expect(packAgeDays('2026-12-05', now)).toBe(-4);
        const at = (date) => offlinePackViews({ packs: [pack({ verifiedDate: date })] }, now, trust)[0];
        expect(at('2026-09-02').stale).toBe(true);
        expect(at('2026-09-02').ageDays).toBe(90);
        expect(at('2026-09-03').stale).toBe(false);
        expect(at('2026-12-20').stale).toBe(false);
    });
    test('eligibility connects to publication trust and blocks unverified, draft, and withdrawn packs', () => {
        const now = new Date('2026-12-01T00:00:00.000Z');
        const views = offlinePackViews(shipped(), now, trust);
        expect(views.map((v) => [v.id, v.eligibility])).toEqual([
            ['cyber-fraud-help', 'awaiting-review'],
            ['travel-preparation', 'awaiting-review'],
            ['checklists-shell', 'unavailable']
        ]);
        expect(views[0].ownerSelfReviewOnly).toBe(true);
        expect(views[0].cacheName).toBe('lasu-pack-cyber-fraud-help-v2026-11-17');
        // Even if a pack claims human-reviewed, an unapproved route fails closed.
        const unbacked = readOfflinePacks({
            packs: [pack({ state: 'human-reviewed', urls: ['guides/unreviewed/', 'offline/'] })]
        }).packs[0];
        expect(evaluatePackEligibility(unbacked, trust).eligibility).toBe('awaiting-review');
        const lowRiskTrust = {
            eligibleHelpRoutes: new Set(['/help/low-risk-guide/']),
            ownerSelfReviewHelpRoutes: new Set(['/help/low-risk-guide/']),
            specialistReviewRequiredHelpRoutes: new Set(),
            reviewedGuideRoutes: new Set(),
            specialistReviewRequiredGuideRoutes: new Set(),
            approvedChecklistCount: 0
        };
        const lowRiskPack = readOfflinePacks({
            packs: [pack({ state: 'human-reviewed', urls: ['help/low-risk-guide/', 'offline/'] })]
        }).packs[0];
        expect(evaluatePackEligibility(lowRiskPack, lowRiskTrust).eligibility).toBe('eligible');
        const withdrawn = readOfflinePacks({
            packs: [pack({ state: 'withdrawn', urls: ['help/report-financial-cyber-fraud/'] })]
        }).packs[0];
        expect(evaluatePackEligibility(withdrawn, trust).eligibility).toBe('withdrawn');
    });
    test('versioned cache names and byte formatting behave deterministically', () => {
        expect(packCacheName('cyber-fraud-help', '2026-11-17')).toBe('lasu-pack-cyber-fraud-help-v2026-11-17');
        expect(packCacheName('travel-preparation')).toBe('lasu-pack-travel-preparation');
        expect(formatBytes(512)).toBe('512 B');
        expect(formatBytes(1536)).toBe('1.5 KB');
        expect(formatBytes(20480)).toBe('20 KB');
    });
});
