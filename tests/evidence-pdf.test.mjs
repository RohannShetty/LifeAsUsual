import { test, expect } from './helpers/expect.mjs';
import { downloadPdf, extractPdfText, findPdfPassage, hasPdfSignature } from '../src/lib/pdf-extract.ts';
import { assessPassage } from '../src/lib/evidence-retrieval.ts';
/** Build a minimal valid PDF in memory so tests never depend on network fixtures. */
function buildPdf(pageTexts) {
    const escape = (text) => text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
    const objects = [];
    objects.push('1 0 obj\n<</Type/Catalog/Pages 2 0 R>>\nendobj\n');
    const kids = pageTexts.map((_, index) => (3 + index * 2) + ' 0 R').join(' ');
    objects.push('2 0 obj\n<</Type/Pages/Kids[' + kids + ']/Count ' + pageTexts.length + '>>\nendobj\n');
    pageTexts.forEach((text, index) => {
        const pageObj = 3 + index * 2;
        const contentObj = 4 + index * 2;
        objects.push(pageObj + ' 0 obj\n<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents ' + contentObj +
            ' 0 R/Resources<</Font<</F1 ' + (3 + pageTexts.length * 2) + ' 0 R>>>>>>\nendobj\n');
        const stream = 'BT /F1 12 Tf 72 720 Td (' + escape(text) + ') Tj ET';
        objects.push(contentObj + ' 0 obj\n<</Length ' + stream.length + '>>\nstream\n' + stream + '\nendstream\nendobj\n');
    });
    objects.push((3 + pageTexts.length * 2) + ' 0 obj\n<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>\nendobj\n');
    let pdf = '%PDF-1.4\n';
    const offsets = [];
    for (const object of objects) {
        offsets.push(pdf.length);
        pdf += object;
    }
    const xref = pdf.length;
    pdf += 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n';
    for (const offset of offsets)
        pdf += String(offset).padStart(10, '0') + ' 00000 n \n';
    pdf += 'trailer\n<</Size ' + (objects.length + 1) + '/Root 1 0 R>>\nstartxref\n' + xref + '\n%%EOF';
    return new TextEncoder().encode(pdf);
}
test.describe('PDF retrieval and extraction (in-memory fixtures)', () => {
    test('signature validation rejects non-PDF bytes', () => {
        expect(hasPdfSignature(new TextEncoder().encode('%PDF-1.4 rest'))).toBe(true);
        expect(hasPdfSignature(new TextEncoder().encode('<html>nope</html>'))).toBe(false);
    });
    test('a text PDF extracts page-numbered text and a passage', async () => {
        const bytes = buildPdf([
            'RBI circular DBR No Leg BC 78 dated 6 July 2017 caps liability at Rs 25,000 for seven working days.',
            'Second page with unrelated filler about weather and crops.',
        ]);
        const extraction = await extractPdfText(bytes);
        expect(extraction.scanned).toBe(false);
        expect(extraction.pages).toHaveLength(2);
        const match = findPdfPassage(extraction, (text) => assessPassage('RBI circular caps liability at Rs 25,000 for seven working days.', text.slice(0, 1200)) !== 'unrelated');
        expect(match.passage).toContain('Rs 25,000');
        expect(match.locator).toBe('p.1 of parsed PDF text');
    });
    test('a registered PDF page is a hard locator and does not fall back to another matching page', async () => {
        const bytes = buildPdf([
            'Other pages mention accounts and passwords but do not contain this guidance.',
            'CERT-In best practices for individual users: use strong and unique passwords for all online accounts.',
            'A later page repeats passwords and account safety in another context.'
        ]);
        const extraction = await extractPdfText(bytes);
        const matches = (text) => /unique passwords for all online accounts/i.test(text);
        expect(findPdfPassage(extraction, matches, 600, 2).passage).toContain('unique passwords');
        expect(findPdfPassage(extraction, matches, 600, 1)).toEqual({ passage: '', locator: '' });
        expect(findPdfPassage(extraction, matches, 600, 3)).toEqual({ passage: '', locator: '' });
    });
    test('a scanned PDF is detected and never faked as text', async () => {
        const bytes = buildPdf(['']);
        const extraction = await extractPdfText(bytes);
        expect(extraction.scanned).toBe(true);
    });
    test('download validates status and signature via stub fetch', async () => {
        const bytes = buildPdf(['Hello.']);
        const okFetch = (async () => new Response(Buffer.from(bytes), { status: 200, headers: { 'content-type': 'application/pdf' } }));
        const ok = await downloadPdf('https://example.org/doc.pdf', okFetch);
        expect(ok.ok).toBe(true);
        expect(ok.contentHash).toMatch(/^sha256:/);
        const notPdf = await downloadPdf('https://example.org/page', (async () => new Response('<html></html>', { status: 200 })));
        expect(notPdf.ok).toBe(false);
        expect(notPdf.error).toContain('not a PDF');
        const missing = await downloadPdf('https://example.org/gone', (async () => new Response('x', { status: 404 })));
        expect(missing.ok).toBe(false);
    });
});
