import { test, expect } from './helpers/expect.mjs';
import http from 'node:http';
import { assessPassage, cacheKey, classifyHttpStatus, contentHash, dedupeCandidates, detectLanguage, detectWall, normalizeUrl, rankCandidates, visibleText, } from '../src/lib/evidence-retrieval.ts';
/** Local fixture server: no external network in tests. */
async function startServer(routes) {
    const hits = {};
    const server = http.createServer((req, res) => {
        const path = (req.url || '/').split('?')[0];
        const route = routes[path] || routes['*'];
        hits[path] = (hits[path] || 0) + 1;
        if (!route) {
            res.writeHead(404).end('missing');
            return;
        }
        const { status, headers, body } = route(hits[path]);
        res.writeHead(status, { 'content-type': 'text/html', ...headers }).end(body);
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const base = 'http://127.0.0.1:' + server.address().port;
    return { base, close: () => new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve()))) };
}
const AltaPage = (extra = '') => '<html><head><title>Helpline 1930</title></head><body><h1>National cyber helpline 1930</h1>' +
    '<p>Call 1930 within 24 hours to report financial fraud. The helpline operates in every state. ' +
    'Contact your bank immediately and keep transaction records for the complaint. '.repeat(8) +
    '</p>' + extra + '</body></html>';
test.describe('retrieval status semantics (local fixtures)', () => {
    test('2xx/403/404/429/5xx classify correctly and redirects resolve', async () => {
        const { base, close } = await startServer({
            '/ok': () => ({ status: 200, body: AltaPage() }),
            '/denied': () => ({ status: 403, body: 'forbidden' }),
            '/gone': () => ({ status: 404, body: 'missing' }),
            '/slow': (count) => (count === 1 ? { status: 429, headers: { 'retry-after': '0' }, body: 'slow' } : { status: 200, body: AltaPage() }),
            '/flaky': (count) => (count === 1 ? { status: 503, body: 'oops' } : { status: 200, body: AltaPage() }),
            '/moved': () => ({ status: 302, headers: { location: '/ok' }, body: '' }),
        });
        try {
            expect(classifyHttpStatus('http-200')).toBe('success');
            expect(classifyHttpStatus('http-301')).toBe('unknown');
            expect(classifyHttpStatus('http-401')).toBe('denied');
            expect(classifyHttpStatus('http-403')).toBe('denied');
            expect(classifyHttpStatus('http-404')).toBe('missing');
            expect(classifyHttpStatus('http-410')).toBe('missing');
            expect(classifyHttpStatus('http-429')).toBe('rate-limited');
            expect(classifyHttpStatus('http-503')).toBe('server-error');
            expect(classifyHttpStatus('fetch-failed')).toBe('network-failure');
            const redirected = await fetch(base + '/moved', { redirect: 'follow' });
            expect(redirected.status).toBe(200);
            expect(redirected.url).toBe(base + '/ok');
        }
        finally {
            await close();
        }
    });
    test('walls and empty shells are detected, never bypassed', () => {
        expect(detectWall('x', '<p>Complete the captcha to continue, unusual traffic detected.</p>')).toBe('captcha');
        expect(detectWall('Login', '<p>Sign in to continue reading this article.</p>')).toBe('auth');
        expect(detectWall('x', '<p>short</p>')).toBe('empty-shell');
        expect(detectWall('Helpline 1930', AltaPage())).toBe(null);
        expect(visibleText('<script>alert(1)</script><p>Hello <b>world</b></p>')).toBe('Hello world');
    });
    test('language is recorded, not assumed', () => {
        expect(detectLanguage('The helpline number is 1930 and works in every state of the country today without interruption.')).toBe('en');
        expect(detectLanguage('艾滋病防治条例是为了预防控制艾滋病的发生与流行保障人体健康制定的法规条例内容')).toBe('zh');
        expect(detectLanguage('राष्ट्रीय साइबर हेल्पलाइन नंबर 1930 है और यह सभी राज्यों में कार्य करती है')).toBe('hi');
        expect(detectLanguage('')).toBe('unknown');
    });
    test('candidate ranking prefers Indian official sources deterministically', () => {
        const ranked = rankCandidates([
            'https://example.com/page?utm_source=x#frag',
            'https://www.rbi.org.in/doc.pdf',
            'https://example.com/page',
            'http://example.com/page/',
        ]);
        expect(ranked[0]).toBe('https://www.rbi.org.in/doc.pdf');
        expect(ranked.filter((url) => url.includes('example.com/page'))).toHaveLength(1);
        expect(normalizeUrl('HTTPS://Example.COM/Page/?utm_source=x#frag')).toBe('https://example.com/Page');
        expect(dedupeCandidates(['https://a.example/x', 'https://a.example/x?utm_campaign=y'])).toHaveLength(1);
    });
    test('passage assessment separates supports, partial, unrelated and contradicts', () => {
        const claim = 'RBI circular of 6 July 2017 caps liability at Rs 25,000 for seven working days.';
        expect(assessPassage(claim, 'The RBI circular of 6 July 2017 caps liability at Rs 25,000 for seven working days.')).toBe('supports');
        expect(assessPassage(claim, 'The RBI issued a circular about liability and working days.')).toBe('partial');
        expect(assessPassage(claim, 'Dinner recipes use fresh vegetables and rice.')).toBe('unrelated');
        expect(assessPassage(claim, 'The RBI circular of 6 July 2017 does not cap liability at Rs 25,000; the rule was withdrawn.')).toBe('contradicts');
    });
    test('hashes are stable and cache keys are deterministic', () => {
        expect(contentHash('abc')).toBe(contentHash('abc'));
        expect(contentHash('abc')).not.toBe(contentHash('abd'));
        expect(cacheKey('https://x.example/y')).toBe(cacheKey('https://x.example/y'));
        expect(cacheKey('https://x.example/y')).not.toBe(cacheKey('https://x.example/z'));
    });
});
