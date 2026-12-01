/**
 * Scholarly-source resolution: Crossref DOI metadata and Europe PMC
 * open-access full text. Metadata and abstracts are discovery aids only —
 * never full-text passage verification.
 */

export interface ScholarlyMetadata {
  doi: string;
  title: string;
  publisher: string;
  publishedDate?: string;
  license?: string;
  fullTextUrls: string[];
  isRetracted: boolean;
  version?: string;
}

export function doiFromUrl(url: string): string | null {
  const match = /doi\.org\/(10\.\d{4,}\/\S+)/i.exec(url);
  if (!match) return null;
  return decodeURIComponent(match[1].replace(/[).;,]+$/, ''));
}

export function isDoiUrl(url: string): boolean {
  return doiFromUrl(url) !== null;
}

interface CrossrefWork {
  title?: string[];
  publisher?: string;
  published?: { 'date-parts'?: number[][] };
  license?: { URL?: string }[];
  link?: { URL?: string; 'content-type'?: string }[];
  updateTo?: unknown[];
}

export async function resolveDoi(doi: string, fetchFn: typeof fetch = fetch): Promise<ScholarlyMetadata | null> {
  try {
    const response = await fetchFn('https://api.crossref.org/works/' + encodeURIComponent(doi), {
      headers: { 'user-agent': 'LifeAsUsual-evidence-retrieval/1.0 (mailto:research@localhost)' },
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { message?: CrossrefWork };
    const work = body.message;
    if (!work) return null;
    const parts = work.published?.['date-parts']?.[0];
    return {
      doi,
      title: work.title?.[0] || '',
      publisher: work.publisher || '',
      publishedDate: parts ? parts.slice(0, 3).join('-') : undefined,
      license: work.license?.[0]?.URL,
      fullTextUrls: (work.link || []).flatMap((link) =>
        /pdf|xml|html|text/i.test(link['content-type'] || '') && link.URL ? [link.URL as string] : [],
      ),
      isRetracted: Array.isArray(work.updateTo) && work.updateTo.length > 0,
    };
  } catch {
    return null;
  }
}

interface EuropePmcResult {
  doi?: string;
  title?: string;
  publisher?: string;
  firstPublicationDate?: string;
  isOpenAccess?: string;
  fullTextUrlList?: { fullTextUrl?: { url?: string }[] };
  inEPMC?: string;
  inPMC?: string;
}

export async function europePmcFullText(
  query: string,
  fetchFn: typeof fetch = fetch,
): Promise<{ title: string; url: string }[]> {
  try {
    const url =
      'https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=' +
      encodeURIComponent(query) +
      '&format=json&pageSize=5&resultType=core';
    const response = await fetchFn(url, {
      headers: { 'user-agent': 'LifeAsUsual-evidence-retrieval/1.0' },
    });
    if (!response.ok) return [];
    const body = (await response.json()) as { resultList?: { result?: EuropePmcResult[] } };
    const results = body.resultList?.result || [];
    const out: { title: string; url: string }[] = [];
    for (const item of results) {
      if (item.isOpenAccess !== 'Y') continue;
      const urls = item.fullTextUrlList?.fullTextUrl || [];
      for (const entry of urls) {
        if (entry.url) out.push({ title: item.title || '', url: entry.url });
      }
    }
    return out;
  } catch {
    return [];
  }
}
