import fs from 'node:fs';
import path from 'node:path';
import { contentHash, findPassage } from '../src/lib/evidence-retrieval';
import { renderPage } from '../src/lib/browser-adapter';
import type { ExtractedClaim } from '../src/lib/claim-extraction';

/** One-off: fetch adjudication source URLs through the repo pipeline and record retrieval evidence. */
const root = path.resolve('.');
const outDir = path.join(root, 'reports', 'evidence');

const jobs: { claimId: string; url: string; text: string }[] = [
  {
    claimId: '1-25-c1',
    url: 'https://iitk.ac.in/counsel/TeleManas.php',
    text: 'Tele-MANAS is a free, 24x7 national mental-health helpline. Anyone can call the toll-free numbers 14416 or 1800-891-4416.',
  },
  {
    claimId: '1-25-c1',
    url: 'https://paper.people.com.cn/rmrb/pc/content/202511/28/content_30117256.html',
    text: 'I answer calls at 12356. Hotline operator profile in Chinese state media.',
  },
  {
    claimId: '1-48-c9',
    url: 'https://medlineplus.gov/ency/article/002772.htm',
    text: 'Do not make a person throw up unless told to do so by the poison control center or a health care provider.',
  },
  {
    claimId: '1-20-c1',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8432443/',
    text: 'Influenza vaccination also reduced by 41 percent both all-cause mortality with 2.9 percent versus 4.9 percent at 12 months.',
  },
];

const results: Record<string, { url: string; status: string; hash: string; passageChars: number; locator: string; title: string }[]> = {};
for (const job of jobs) {
  const page = await renderPage(job.url);
  const claim = { claimId: job.claimId, text: job.text } as ExtractedClaim;
  const found = page.ok ? findPassage(page.text, claim) : { passage: '', locator: '' };
  const entry = {
    status: page.ok ? 'browser-rendered' : 'browser-' + (page.error || 'failed'),
    hash: page.ok ? contentHash(page.text.slice(0, 100000)) : '',
    passageChars: found.passage.length,
    locator: page.ok ? 'rendered DOM text' + (found.locator ? '; ' + found.locator : '') : '',
    title: page.title.slice(0, 160),
  };
  (results[job.claimId] = results[job.claimId] || []).push({ url: job.url, ...entry });
  console.log(job.claimId, page.ok ? 'OK' : 'FAIL', job.url.slice(0, 60), entry.hash.slice(0, 20), 'passage:' + entry.passageChars);
  await new Promise((resolve) => setTimeout(resolve, 1000));
}
fs.writeFileSync(path.join(outDir, 'challenge-source-evidence.json'), JSON.stringify(results, null, 2) + '\n');
console.log('wrote reports/evidence/challenge-source-evidence.json');
