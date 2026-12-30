import { test, expect } from './helpers/expect.mjs';
import { docTypeOf, findPassage, findPassageAtSection, isRetrievableStatus, keywords, visibleText, } from '../src/lib/evidence-retrieval.ts';
const claim = (text) => ({
    claimId: '9-99-c1',
    text,
    kind: 'factual',
    risk: 'high',
    requiresStateEvidence: false,
    sourceCandidates: [],
});
test.describe('retrieval helpers (synthetic fixtures)', () => {
    test('visible text strips scripts, styles and tags', () => {
        const html = '<html><head><style>.x{color:red}</style><script>alert(1)</script></head><body><h1>Helpline 1930</h1><p>Call now.</p></body></html>';
        const text = visibleText(html);
        expect(text).toContain('Helpline 1930');
        expect(text).toContain('Call now.');
        expect(text).toContain('\u001eH1\u001fHelpline 1930\u001f');
    });
    test('a supporting page matches and an unrelated page misses', () => {
        const page = 'National cyber fraud helpline 1930 operates in every state. Call 1930 to report financial fraud within hours.';
        const hit = findPassage(page, claim('The national cyber-fraud helpline number is 1930 and it operates in all States.'));
        expect(hit.passage.length).toBeGreaterThan(20);
        expect(hit.locator).toContain('keyword hits');
        const miss = findPassage('Recipes for dinner: pasta, rice and soup.', claim('The national cyber-fraud helpline number is 1930.'));
        expect(miss).toEqual({ passage: '', locator: '' });
    });
    test('stored passages never carry visibleText heading sentinels', () => {
        const page = visibleText([
            '<h2>Introduction</h2><p>General account security notes.</p>',
            '<h2>Best practices for individual users</h2><p>Use strong and unique passwords for all online accounts and enable two-factor authentication.</p>',
        ].join(''));
        expect(page).toContain('\u001eH2\u001f');
        const hit = findPassage(page, claim('Use strong and unique passwords for all online accounts and enable two-factor authentication.'));
        expect(hit.passage.length).toBeGreaterThan(20);
        expect(hit.passage).not.toMatch(/[\u001e\u001f]/);
        expect(hit.passage).toContain('Use strong and unique passwords');
    });
    test('a registered HTML section is a hard locator and cannot fall back to matching text elsewhere', () => {
        const page = visibleText([
            '<h2>Introduction</h2><p>Enable account security and use passwords.</p>',
            '<h2>VI. Best practices for individual users</h2>',
            '<p>Use strong and unique passwords for all online accounts. Use a password manager.</p>',
            '<p>Enable two-factor authentication wherever available.</p>',
            '<h2>Other sections</h2><p>Other sections repeat general account-security terms without the specific instruction.</p>'
        ].join(''));
        const result = findPassageAtSection(page, claim('Use a strong and unique password for every online account.'), 'VI. Best practices for individual users; items i–ii (HTML lines 202–204)');
        expect(result.passage).toContain('strong and unique passwords');
        expect(result.locator).toContain('registered section');
        const missing = findPassageAtSection(page, claim('Use a strong and unique password for every online account.'), 'Tax filing > Documents for dependants');
        const absentHeading = findPassageAtSection(page, claim('Use a strong and unique password for every online account.'), 'VI. Password recovery > Security questions');
        expect(missing).toEqual({ passage: '', locator: '' });
        expect(absentHeading).toEqual({ passage: '', locator: '' });
    });
    test('a thin overlap is a miss, not a passage', () => {
        const page = 'Helpline information is available. Contact details follow on the next page of this long document about other topics entirely.';
        const result = findPassage(page, claim('The RBI circular of 6 July 2017 caps liability at Rs 25,000 for seven working days.'));
        expect(result.passage).toBe('');
    });
    test('keywords drop stopwords and short tokens', () => {
        expect(keywords('Call the helpline in 2026!')).toEqual(['helpline']);
    });
    test('document types and retrievable statuses', () => {
        expect(docTypeOf('application/pdf', 'https://x/y.pdf')).toBe('pdf');
        expect(docTypeOf('text/html', 'https://x/y')).toBe('web-page');
        expect(isRetrievableStatus('http-200')).toBe(true);
        expect(isRetrievableStatus('http-403')).toBe(true);
        expect(isRetrievableStatus('fetch-failed')).toBe(false);
        expect(isRetrievableStatus('http-404')).toBe(false);
    });
});
