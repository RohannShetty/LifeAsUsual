import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import {
  DEFAULT_STALE_AFTER_DAYS,
  offlinePackViews,
  packAgeDays,
  packCacheName,
  readOfflinePacks
} from '../src/lib/offline-packs';

const shipped = () => JSON.parse(fs.readFileSync('data/offline-packs.json', 'utf8'));

const pack = (overrides: Record<string, unknown> = {}) => ({
  id: 'synthetic-pack',
  title: 'Synthetic pack',
  locale: 'en-IN',
  state: 'ai-reviewed-draft',
  contentRevision: '2026-11-28',
  verifiedDate: '2026-11-28',
  urls: ['chapters/21-travel-and-abroad-safety/', 'offline/'],
  ...overrides
});

test.describe('offline pack manifest (pure)', () => {
  test('the shipped manifest lists two valid packs with base-relative routes', () => {
    const manifest = readOfflinePacks(shipped());
    expect(manifest.packs.map((entry) => entry.id)).toEqual(['travel-preparation', 'checklists-shell']);
    expect(manifest.staleAfterDays).toBe(DEFAULT_STALE_AFTER_DAYS);
    for (const entry of manifest.packs) {
      expect(entry.urls.length).toBeGreaterThan(0);
      for (const url of entry.urls) expect(url.startsWith('/')).toBe(false);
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
    const at = (date: string) => offlinePackViews({ packs: [pack({ verifiedDate: date })] }, now)[0];
    expect(at('2026-09-02').stale).toBe(true);
    expect(at('2026-09-02').ageDays).toBe(90);
    expect(at('2026-09-03').stale).toBe(false);
    expect(at('2026-12-20').stale).toBe(false);
  });

  test('a manifest may tighten the stale window and views carry the pack cache name', () => {
    const now = new Date('2026-12-01T00:00:00.000Z');
    const views = offlinePackViews({ staleAfterDays: 2, packs: [pack({ verifiedDate: '2026-11-28' })] }, now);
    expect(views[0].stale).toBe(true);
    expect(views[0].cacheName).toBe('lasu-pack-synthetic-pack');
    expect(packCacheName('travel-preparation')).toBe('lasu-pack-travel-preparation');
    expect(offlinePackViews(shipped(), now).map((view) => view.stale)).toEqual([false, true]);
  });
});
