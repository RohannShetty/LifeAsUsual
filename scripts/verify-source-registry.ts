/**
 * Fail-closed source registry for claim citations.
 *
 * A claim's `sourceIds` must resolve to a document a reader can open. This gate
 * reads every identifier cited in data/india-publications.json and checks it
 * against data/source-registry.json. It never records a source and never marks
 * one verified: an entry exists only because someone read the document.
 */
import fs from 'node:fs';
import path from 'node:path';
import { sourceRegistryErrors, type SourceRegistry } from '../src/lib/source-registry';

const readText = (relativePath: string): string => fs.readFileSync(path.resolve(relativePath), 'utf8');

function readJsonArray<T>(relativePath: string, label: string): T[] {
  try {
    const parsed: unknown = JSON.parse(readText(relativePath));
    if (!Array.isArray(parsed)) throw new Error('expected an array');
    return parsed as T[];
  } catch (error) {
    throw new Error('Cannot read ' + label + ' from ' + relativePath + ': ' + (error as Error).message);
  }
}

function readRegistry(relativePath: string): SourceRegistry {
  try {
    return JSON.parse(readText(relativePath)) as SourceRegistry;
  } catch (error) {
    throw new Error('Cannot read the source registry from ' + relativePath + ': ' + (error as Error).message);
  }
}

interface PublicationRecord {
  route?: string;
  lesson?: { claims?: { id?: string; sourceIds?: string[] }[] };
}

const publications = readJsonArray<PublicationRecord>('data/india-publications.json', 'the publication registry');
const registry = readRegistry('data/source-registry.json');

const referencedIds = new Set<string>();
for (const record of publications) {
  for (const claim of record.lesson?.claims ?? []) {
    for (const sourceId of claim.sourceIds ?? []) referencedIds.add(sourceId);
  }
}

const errors = sourceRegistryErrors(registry, referencedIds);

if (errors.length > 0) {
  console.error('Source registry gate failed closed:');
  for (const error of errors) console.error(' - ' + error);
  process.exitCode = 1;
} else {
  console.log(
    'Source registry gate passed: ' + referencedIds.size + ' cited source(s), all resolved and all registered entries cited.'
  );
}
