import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const hubTitle = 'How to Live Better — Editorial Hub';
export const databaseNames = {
  canonical: 'Canonical Lessons & Guides',
  language: 'Language Overrides',
  cityState: 'City & State Overrides',
  informationFlow: 'Information Flow',
} as const;

type RichText = { plain_text?: string; text?: { content: string } };
type NotionProperty = { type: string; title?: RichText[]; rich_text?: RichText[] };
export type NotionRow = {
  id: string;
  object: string;
  url?: string;
  title?: RichText[];
  properties?: Record<string, NotionProperty>;
  parent?: { page_id?: string };
};
type List = { results: NotionRow[]; has_more: boolean; next_cursor: string | null };
export type NotionRequest = <T>(method: string, path: string, body?: object) => Promise<T>;
type NotionProxy = (url: string, options: {
  method: string; headers: Record<string, string>; body?: object;
}) => Promise<Response>;

export function isMain(url: string): boolean {
  return Boolean(process.argv[1] && resolve(process.argv[1]) === fileURLToPath(url));
}

function richText(value: string) {
  const chars = Array.from(value);
  const chunks = [];
  for (let offset = 0; offset < chars.length; offset += 1000) {
    chunks.push({ type: 'text', text: { content: chars.slice(offset, offset + 1000).join('') } });
  }
  if (chunks.length > 100) throw new Error('The text is too long for a Notion property.');
  return chunks;
}

function asText(value: RichText[] = []): string {
  return value.map((part) => part.plain_text ?? part.text?.content ?? '').join('');
}

export function propertyText(row: NotionRow, name: string): string {
  const property = row.properties?.[name];
  if (property?.type === 'title' && Array.isArray(property.title)) return asText(property.title);
  if (property?.type === 'rich_text' && Array.isArray(property.rich_text)) return asText(property.rich_text);
  throw new Error(`Row ${row.id} has no text property named ${name}.`);
}

export function createNotionRequest(proxy?: NotionProxy): NotionRequest {
  const token = process.env.NOTION_TOKEN;
  const localComposio = join(homedir(), '.composio', 'composio.exe');
  const composio = process.env.COMPOSIO_BIN || (existsSync(localComposio) ? localComposio : 'composio');
  const headers = { 'Notion-Version': '2022-06-28', 'Content-Type': 'application/json' };
  let nextRequest = 0;

  return async function request<T>(method: string, path: string, body?: object): Promise<T> {
    const url = 'https://api.notion.com/v1' + path;
    for (let attempt = 0; ; attempt++) {
      const start = Math.max(Date.now(), nextRequest);
      nextRequest = start + 350;
      await delay(start - Date.now());
      let data: T & { object?: string; status?: number; code?: string };
      let retryAfter = 0;
      if (token || proxy) {
        const response = proxy ? await proxy(url, { method, headers, body }) : await fetch(url, {
          method, headers: { ...headers, Authorization: 'Bearer ' + token },
          body: body ? JSON.stringify(body) : undefined,
          signal: AbortSignal.timeout(60_000),
        });
        retryAfter = Number(response.headers.get('Retry-After')) || 0;
        data = await response.json();
        if (!response.ok) data.status = response.status;
      } else {
        const args = ['proxy', '--toolkit', 'notion', '--method', method];
        for (const [key, value] of Object.entries(headers)) args.push('--header', `${key}: ${value}`);
        if (body) args.push('--data', '-');
        args.push(url);
        data = JSON.parse(await new Promise<string>((done, reject) => {
          const child = spawn(composio, args, {
            stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true, signal: AbortSignal.timeout(60_000),
          });
          let stdout = '';
          child.stdout.setEncoding('utf8').on('data', (chunk: string) => { stdout += chunk; });
          child.on('error', reject);
          child.stdin.on('error', reject);
          child.on('close', (code) => {
            if (stdout.trim()) done(stdout);
            else reject(new Error(`Composio request failed with exit code ${code}.`));
          });
          child.stdin.end(body ? JSON.stringify(body) : undefined);
        }));
      }
      if (data.status === 429 && attempt < 5) {
        await delay(Math.max(retryAfter * 1000, 1000 * 2 ** attempt));
        continue;
      }
      if (data.object === 'error' || (data.status && data.status >= 400)) {
        throw new Error(`Notion ${method} ${path} failed (${data.status ?? data.code}).`);
      }
      return data;
    }
  };
}

export async function listRows(request: NotionRequest, path: string, body: object = {}, method = 'POST') {
  const rows: NotionRow[] = [];
  let cursor: string | null = null;
  do {
    const page: List = await request<List>(
      method,
      method === 'GET' && cursor ? `${path}?start_cursor=${encodeURIComponent(cursor)}` : path,
      method === 'GET' ? undefined : { ...body, page_size: 100, ...(cursor ? { start_cursor: cursor } : {}) },
    );
    rows.push(...page.results);
    if (page.has_more && (!page.next_cursor || page.next_cursor === cursor)) {
      throw new Error('Notion returned an invalid page cursor.');
    }
    cursor = page.has_more ? page.next_cursor : null;
  } while (cursor);
  return rows;
}

async function findHub(request: NotionRequest, create = false) {
  const parentId = process.env.NOTION_PARENT_PAGE_ID;
  const configuredHub = process.env.NOTION_HUB_PAGE_ID;
  if (configuredHub) return request<NotionRow>('GET', '/pages/' + notionId(configuredHub));

  const candidates = await listRows(request, '/search', { query: hubTitle, filter: { property: 'object', value: 'page' } });
  const matches = candidates.filter((row) =>
    asText(Object.values(row.properties ?? {}).find((prop) => prop.type === 'title')?.title) === hubTitle
    && (!parentId || row.parent?.page_id?.replaceAll('-', '') === parentId.replaceAll('-', '')));
  if (matches.length > 1) throw new Error('Set NOTION_HUB_PAGE_ID to select the editorial hub.');
  if (matches[0]) return matches[0];
  if (!create) throw new Error('The Notion editorial hub does not exist.');
  return request<NotionRow>('POST', '/pages', {
    parent: parentId ? { page_id: notionId(parentId) } : { workspace: true },
    properties: { title: { type: 'title', title: richText(hubTitle) } },
  });
}

function notionId(id: string): string {
  if (!/^(?:[a-f\d]{32}|[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12})$/i.test(id)) {
    throw new Error('Use a valid Notion page ID.');
  }
  return id;
}

const fields = {
  canonical: ['Stable ID', 'Kind', 'Chapter', 'Number', 'Anchor', 'Route', 'Copy'],
  language: ['Target ID', 'Locale', 'Copy', 'Review Status', 'Approval'],
  cityState: ['Target ID', 'State', 'City', 'Notes', 'Review Status', 'Approval'],
  informationFlow: ['Stable ID', 'Copy', 'Review Status', 'Approval'],
};

export async function editorialDatabases(request: NotionRequest, create = false) {
  const hub = await findHub(request, create);
  const blocks = await listRows(request, `/blocks/${hub.id}/children`, {}, 'GET');
  const ids = {} as Record<keyof typeof fields, string>;
  for (const key of Object.keys(fields) as (keyof typeof fields)[]) {
    const title = databaseNames[key];
    const matches = blocks.filter((block: NotionRow & { child_database?: { title: string } }) =>
      block.object === 'block' && block.child_database?.title === title);
    if (matches.length > 1) throw new Error(`The hub contains duplicate databases named ${title}.`);
    if (matches[0]) {
      ids[key] = matches[0].id;
      continue;
    }
    if (!create) throw new Error(`The hub has no database named ${title}.`);
    const properties = Object.fromEntries(fields[key].map((name) => [name, { rich_text: {} }]));
    const database = await request<NotionRow>('POST', '/databases', {
      parent: { page_id: hub.id }, title: richText(title), properties: { Name: { title: {} }, ...properties },
    });
    ids[key] = database.id;
  }
  return { hub, ids };
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
}

type Tip = { id: string; chapter: number; tip: number; title: string; inPlainWords: string; cost: string; benefit: string; caveats: string };
type Chapter = { chapter: number; slug: string; tips: Tip[] };
type Guide = {
  slug: string; title: string; subtitle: string; summary: string;
  sections: {
    heading: string;
    items?: { text: string }[];
    prose?: string[];
    table?: { headers: string[]; rows: string[][] };
  }[];
};
export function canonicalInventory() {
  const source = readJson<Chapter[]>('data/en/all-chapters.json');
  const india = new Map(readdirSync(new URL('../data/en-in/chapters/', import.meta.url))
    .filter((file) => file.endsWith('.json'))
    .map((file) => readJson<Chapter>('data/en-in/chapters/' + file))
    .map((chapter) => [chapter.chapter, chapter]));
  const chapters = source.map((chapter) => india.get(chapter.chapter) ?? chapter);
  const tips = chapters.flatMap((ch) => ch.tips.map((tip) => ({
    id: tip.id, title: tip.title, kind: 'tip', chapter: ch.chapter, number: tip.tip,
    anchor: `${tip.chapter}-${tip.tip}`,
    route: `/chapters/${String(ch.chapter).padStart(2, '0')}-${ch.slug}/`,
    copy: [tip.inPlainWords, tip.cost, tip.benefit, tip.caveats].filter(Boolean).join('\n\n'),
  })));
  const guides = readJson<Guide[]>('data/en/guides.json').map((guide) => ({
    id: guide.slug, title: guide.title, kind: 'guide', chapter: null, number: null, anchor: null,
    route: `/guides/${guide.slug}/`,
    copy: [guide.subtitle, guide.summary, ...guide.sections.map((section) =>
      [
        section.heading,
        ...(section.items ?? []).map((item) => item.text),
        ...(section.prose ?? []),
        ...(section.table ? [section.table.headers, ...section.table.rows].map((row) => row.join(' | ')) : []),
      ].join('\n'))].filter(Boolean).join('\n\n'),
  }));
  const helpDir = new URL('../src/pages/help/', import.meta.url);
  const help = readdirSync(helpDir).filter((file) => /^[a-z0-9-]+\.astro$/.test(file)).sort().map((file) => {
    const page = readFileSync(new URL(file, helpDir), 'utf8');
    const quoted = (name: string) => page
      .match(new RegExp(`const ${name} =\\s*('(?:[^'\\\\]|\\\\.)*'|"(?:[^"\\\\]|\\\\.)*")`))?.[1]
      ?.slice(1, -1).replace(/\\(['"\\])/g, '$1');
    const literal = page.match(/<BaseLayout title="([^"]+)" description="([^"]+)"/);
    const title = literal?.[1] ?? quoted('pageTitle');
    const description = literal?.[2] ?? quoted('pageDescription');
    if (!title || !description) throw new Error(`The help page ${file} has no static title and description.`);
    const id = file.slice(0, -'.astro'.length);
    return {
      id, title, kind: 'help', chapter: null, number: null,
      anchor: null, route: `/help/${id}/`, copy: description,
    };
  });
  return { chapters: chapters.length, tips, guides, help };
}

export async function backfill(request = createNotionRequest()) {
  const { chapters, tips, guides, help } = canonicalInventory();
  const items = [...tips, ...guides, ...help];
  const catalog = new Set(items.map(({ id }) => id));
  if (catalog.size !== items.length || chapters !== 34 || tips.length !== 765 || !help.length) {
    throw new Error('The canonical inventory is incomplete or contains duplicate IDs.');
  }
  const count = { chapters, tips: tips.length, guides: guides.length, help: help.length, total: items.length };
  if (process.argv.includes('--dry-run')) {
    console.log(JSON.stringify({ dryRun: true, ...count }));
    return;
  }
  const { hub, ids } = await editorialDatabases(request, true);
  console.log(JSON.stringify({ hub: hub.url, ids }));
  const readIds = async () => {
    const pages = await listRows(request, `/databases/${ids.canonical}/query`);
    const existing = pages.map((page) => propertyText(page, 'Stable ID'));
    if (existing.includes('') || new Set(existing).size !== existing.length) {
      throw new Error('The canonical database contains missing or duplicate IDs.');
    }
    return new Set(existing);
  };
  const existing = await readIds();
  const pending = items.filter(({ id }) => !existing.has(id));
  console.log(JSON.stringify({ alreadyPresent: items.length - pending.length, pending: pending.length }));
  for (let offset = 0; offset < pending.length; offset += 3) {
    const batch = pending.slice(offset, offset + 3);
    const writes = await Promise.allSettled(batch.map(async (item) => {
      const values = {
        'Stable ID': item.id, Kind: item.kind, Chapter: String(item.chapter ?? ''),
        Number: String(item.number ?? ''), Anchor: item.anchor ?? '', Route: item.route, Copy: item.copy,
      };
      await request('POST', '/pages', {
        parent: { database_id: ids.canonical },
        properties: {
          ...Object.fromEntries(Object.entries(values).map(([key, value]) => [key, { rich_text: richText(value) }])),
          Name: { title: richText(item.title) },
        },
      });
    }));
    const failure = writes.find((result) => result.status === 'rejected');
    if (failure) throw failure.reason;
    if ((offset + batch.length) % 75 === 0) console.log(`Created ${offset + batch.length} rows.`);
  }
  const verified = await readIds();
  if (items.some(({ id }) => !verified.has(id))) throw new Error('The Notion backfill is incomplete.');
  console.log(JSON.stringify({ verified: count, databaseRows: verified.size, created: pending.length }));
}

if (isMain(import.meta.url)) await backfill();
