import { createHash } from 'node:crypto';

/**
 * Content integrity for an offline pack.
 *
 * The build already fails when a referenced asset is missing. It does not record
 * what the pack contained, so a stale cache, a truncated download or a swapped
 * file stays invisible until the page renders broken on the device.
 *
 * A pack is its routes plus its assets. Hashing only the assets would give two
 * packs that serve different pages the same identity whenever they share a shell,
 * so both parts feed the pack hash.
 */
export interface PackIntegrity {
  /** Asset path relative to dist/ mapped to its SHA-256 hex digest. */
  integrity: Record<string, string>;
  /** One hash over the routes and the sorted asset/digest pairs. */
  packHash: string;
}

export function sha256Hex(content: Uint8Array): string {
  return createHash('sha256').update(content).digest('hex');
}

function compareStrings(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

/** One hash over the routes and the sorted path/digest pairs. */
function packHashOf(urls: string[], integrity: Record<string, string>): string {
  const lines = [...urls].sort(compareStrings).map((url) => 'url\u0000' + url);
  for (const [assetPath, digest] of Object.entries(integrity).sort(([a], [b]) => compareStrings(a, b))) {
    lines.push('asset\u0000' + assetPath + '\u0000' + digest);
  }
  return sha256Hex(new TextEncoder().encode(lines.join('\n')));
}

/**
 * Hash every asset and derive one pack hash over the routes and sorted pairs.
 *
 * Throws when `read` throws, so an unreadable asset fails the build instead of
 * producing a pack with a hole in it.
 */
export function computePackIntegrity(
  urls: string[],
  assetPaths: string[],
  read: (assetPath: string) => Uint8Array
): PackIntegrity {
  const integrity: Record<string, string> = {};
  for (const assetPath of [...assetPaths].sort(compareStrings)) {
    if (assetPath in integrity) continue;
    integrity[assetPath] = sha256Hex(read(assetPath));
  }
  return { integrity, packHash: packHashOf(urls, integrity) };
}

/** Report every way a stored pack entry disagrees with the bytes on disk. */
export function verifyPackIntegrity(
  entry: {
    id: string;
    urls?: string[];
    assets: string[];
    integrity?: Record<string, string>;
    packHash?: string;
  },
  read: (assetPath: string) => Uint8Array
): string[] {
  const problems: string[] = [];
  const stored = entry.integrity ?? {};
  const digests: Record<string, string> = {};
  let everyAssetReadable = true;
  for (const assetPath of entry.assets) {
    const expected = stored[assetPath];
    if (!expected) {
      problems.push(entry.id + ': no integrity hash recorded for ' + assetPath);
      everyAssetReadable = false;
      continue;
    }
    let actual: string;
    try {
      actual = sha256Hex(read(assetPath));
    } catch {
      problems.push(entry.id + ': asset is unreadable: ' + assetPath);
      everyAssetReadable = false;
      continue;
    }
    digests[assetPath] = actual;
    if (actual !== expected) {
      problems.push(entry.id + ': content does not match the manifest hash: ' + assetPath);
    }
  }
  for (const extra of Object.keys(stored)) {
    if (!entry.assets.includes(extra)) {
      problems.push(entry.id + ': integrity hash recorded for an unlisted asset: ' + extra);
    }
  }
  // Compare the pack hash only when every asset was readable, because a missing
  // digest would otherwise report a hash mismatch on top of the real problem.
  if (everyAssetReadable && entry.packHash !== packHashOf(entry.urls ?? [], digests)) {
    problems.push(entry.id + ': packHash does not match the recorded pack');
  }
  return problems;
}
