import { test, expect } from './helpers/expect.mjs';
import { doiFromUrl, europePmcFullText, isDoiUrl, resolveDoi } from '../src/lib/scholarly.ts';
const jsonFetch = (body, ok = true) => (async () => new Response(JSON.stringify(body), { status: ok ? 200 : 500 }));
test.describe('scholarly resolution (stubbed fixtures)', () => {
    test('DOI detection and normalization', () => {
        expect(isDoiUrl('https://doi.org/10.1192/bjp.181.3.193')).toBe(true);
        expect(isDoiUrl('https://example.org/page')).toBe(false);
        expect(doiFromUrl('https://doi.org/10.1192/bjp.181.3.193).')).toBe('10.1192/bjp.181.3.193');
    });
    test('Crossref metadata records licence, date and retraction flags', async () => {
        const meta = await resolveDoi('10.1192/bjp.181.3.193', jsonFetch({
            message: {
                title: ['Fatal and non-fatal repetition of self-harm'],
                publisher: 'Royal College of Psychiatrists',
                published: { 'date-parts': [[2002, 9]] },
                license: [{ URL: 'https://creativecommons.org/licenses/by/4.0/' }],
                link: [{ URL: 'https://example.org/full.pdf', 'content-type': 'application/pdf' }],
                updateTo: [],
            },
        }));
        expect(meta?.title).toContain('self-harm');
        expect(meta?.publishedDate).toBe('2002-9');
        expect(meta?.license).toContain('creativecommons');
        expect(meta?.fullTextUrls).toEqual(['https://example.org/full.pdf']);
        expect(meta?.isRetracted).toBe(false);
        const gone = await resolveDoi('10.9/unknown', jsonFetch({}, false));
        expect(gone).toBe(null);
    });
    test('Europe PMC returns only open-access full texts', async () => {
        const hits = await europePmcFullText('TITLE:"self-harm"', jsonFetch({
            resultList: {
                result: [
                    { title: 'Open paper', isOpenAccess: 'Y', fullTextUrlList: { fullTextUrl: [{ url: 'https://example.org/oa.pdf' }] } },
                    { title: 'Closed paper', isOpenAccess: 'N', fullTextUrlList: { fullTextUrl: [{ url: 'https://example.org/closed' }] } },
                ],
            },
        }));
        expect(hits).toEqual([{ title: 'Open paper', url: 'https://example.org/oa.pdf' }]);
    });
});
