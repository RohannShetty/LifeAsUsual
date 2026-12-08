import { createHash } from 'node:crypto';

/**
 * Content integrity for an offline pack.
 *
 * The build already fails when a referenced asset is missing. It does not record
 * what the asset contained, so a stale cache, a truncated download or a swapped
 * file stays invisible until the page renders broken on the device. These hashes
 * make that detectable, and they let a cache revision change when content
 * changes even though the URL does not.
 */
export interface PackIntegrity {
  /** Asset path relative to dist/ mapped to its SHA-256 hex digest. */
  integrity: Record<string, string>;
  /** One hash over every sorted path/digest pair, for whole-pack comparison. */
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

/** One hash over the sorted path/digest pairs, for whole-pack comparison. */
function packHashOf(integrity: Record<string, string>): string {
  const manifest = Object.entries(integrity)
    .sort(([a], [b]) => compareStrings(a, b))
    .map(([assetPath, digest]) => assetPath + '\u0000' + digest)
    .join('\n');
  return sha256Hex(new TextEncoder().encode(manifest));
}

/**
 * Hash every asset and derive one pack hash over the sorted pairs.
 *
 * Throws when `read` throws, so an unreadable asset fails the build instead of
 * producing a pack with a hole in it.
 */
export function computePackIntegrity(
  assetPaths: string[],
  read: (assetPath: string) => Uint8Array
): PackIntegrity {
  const integrity: Record<string, string> = {};
  for (const assetPath of [...assetPaths].sort(compareStrings)) {
    if (assetPath in integrity) continue;
    integrity[assetPath] = sha256Hex(read(assetPath));
  }
  return { integrity, packHash: packHashOf(integrity) };
}

/** Report every way a stored pack entry disagrees with the bytes on disk. */
export function verifyPackIntegrity(
  entry: { id: string; assets: string[]; integrity?: Record<string, string>; packHash?: string },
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
  if (everyAssetReadable && entry.packHash !== packHashOf(digests)) {
    problems.push(entry.id + ': packHash does not match the listed assets');
  }
  return problems;
}
