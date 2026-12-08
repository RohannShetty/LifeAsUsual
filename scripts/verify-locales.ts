/**
 * Verify locale UI-string review provenance and publish its coverage report.
 *
 * data/locales/ui-strings.json records, per locale, who (if anyone) reviewed
 * the translated strings and how. Without a build-time check a bundle could
 * silently claim a reviewer it does not have, so this script runs the shared
 * validator, writes reports/locales/coverage.md, and in --check mode fails
 * when the committed report no longer matches the registry.
 *
 * It never edits the registry and never records a reviewer.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  SUPPORTED_LOCALES,
  validateLocaleRegistry,
  type SupportedLocale,
  type UiStringsRegistry,
} from "../src/lib/locales.ts";

const BT = String.fromCharCode(96);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const REGISTRY_PATH = path.join(ROOT, "data/locales/ui-strings.json");
const REPORT_PATH = path.join(ROOT, "reports/locales/coverage.md");
const SOURCE_CHAPTERS = path.join(ROOT, "data/en-in/chapters");
const SRC_DIR = path.join(ROOT, "src");
const SOURCE_LOCALE: SupportedLocale = "en-IN";

const SOURCE_EXTENSIONS = new Set([".astro", ".ts", ".tsx", ".js", ".mjs", ".cjs"]);
const KEY_ATTR = /data-locale-key\s*=\s*"([A-Za-z0-9_]+)"/g;
const ARIA_ATTR = /data-locale-aria\s*=\s*"([A-Za-z0-9_]+)"/g;
const NAV_KEY = /localeKey\s*:\s*['"]([A-Za-z0-9_]+)['"]/g;
const DIRECT_READ = /\.strings\.([A-Za-z0-9_]+)/g;

export interface KeyUsage {
  /** Registry key -> source files binding it through data-locale-key. */
  dom: Map<string, string[]>;
  /** Registry key -> source files binding it through data-locale-aria. */
  aria: Map<string, string[]>;
  /** Keys exposed as `localeKey` entries and rendered by data-locale-key={...}. */
  nav: string[];
  /** Registry key -> source files reading it directly with `strings.<key>`. */
  direct: Map<string, string[]>;
}

export interface CorpusCount {
  chapters: number;
  tips: number;
}

export interface LocaleCorpus extends CorpusCount {
  locale: SupportedLocale;
  directory: string;
  exists: boolean;
}

function relativeToRoot(target: string): string {
  return path.relative(ROOT, target).split(path.sep).join("/");
}

function addReference(map: Map<string, string[]>, key: string, file: string): void {
  const files = map.get(key);
  if (!files) {
    map.set(key, [file]);
    return;
  }
  if (!files.includes(file)) files.push(file);
}

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (SOURCE_EXTENSIONS.has(path.extname(entry.name))) files.push(full);
  }
  return files;
}

/**
 * Find which registry keys the UI actually references. Literal attributes are
 * read directly; `data-locale-key={item.localeKey}` is resolved through the
 * `localeKey:` entries that feed those lists.
 */
export function collectKeyUsage(srcDir: string = SRC_DIR): KeyUsage {
  const dom = new Map<string, string[]>();
  const aria = new Map<string, string[]>();
  const direct = new Map<string, string[]>();
  const nav = new Set<string>();
  for (const file of walk(srcDir)) {
    const relative = relativeToRoot(file);
    const text = fs.readFileSync(file, "utf8");
    for (const match of text.matchAll(KEY_ATTR)) addReference(dom, match[1], relative);
    for (const match of text.matchAll(ARIA_ATTR)) addReference(aria, match[1], relative);
    for (const match of text.matchAll(NAV_KEY)) nav.add(match[1]);
    for (const match of text.matchAll(DIRECT_READ)) addReference(direct, match[1], relative);
  }
  return { dom, aria, nav: [...nav].sort(), direct };
}

export interface UsageSummary {
  /** Keys bound to a DOM element, directly or through a nav `localeKey` entry. */
  swapped: string[];
  /** Keys read from the registry outside the DOM swap. */
  directOnly: string[];
  /** Keys with no reference anywhere in src/. */
  orphaned: string[];
}

/** Split registry keys into swapped, direct-read and orphaned buckets. */
export function summarizeUsage(keys: string[], usage: KeyUsage): UsageSummary {
  const swapped = keys.filter((key) => usage.dom.has(key) || usage.aria.has(key) || usage.nav.includes(key));
  const directOnly = keys.filter((key) => !swapped.includes(key) && usage.direct.has(key));
  const orphaned = keys.filter((key) => !swapped.includes(key) && !usage.direct.has(key));
  return { swapped, directOnly, orphaned };
}

/**
 * Keys that src/ references but the registry does not define.
 *
 * The DOM swap skips an undefined key without a word, so a typo in
 * data-locale-key leaves English text in a translated UI and nothing fails.
 */
export function unknownReferencedKeys(keys: string[], usage: KeyUsage): string[] {
  const known = new Set(keys);
  const referenced = new Set<string>([
    ...usage.dom.keys(),
    ...usage.aria.keys(),
    ...usage.nav,
    ...usage.direct.keys(),
  ]);
  return [...referenced].filter((key) => !known.has(key)).sort();
}

export function countCorpus(dir: string): CorpusCount {
  if (!fs.existsSync(dir)) return { chapters: 0, tips: 0 };
  let chapters = 0;
  let tips = 0;
  for (const name of fs.readdirSync(dir).sort()) {
    if (!name.endsWith(".json")) continue;
    chapters += 1;
    const data = JSON.parse(fs.readFileSync(path.join(dir, name), "utf8")) as { tips?: unknown[] };
    if (Array.isArray(data.tips)) tips += data.tips.length;
  }
  return { chapters, tips };
}

export function countTranslatedCorpora(): LocaleCorpus[] {
  return SUPPORTED_LOCALES.filter((locale) => locale !== SOURCE_LOCALE).map((locale) => {
    const directory = path.join(ROOT, "data", locale.toLowerCase(), "chapters");
    return {
      locale,
      directory: relativeToRoot(directory),
      exists: fs.existsSync(directory),
      ...countCorpus(directory),
    };
  });
}

export interface TranslationCoverage {
  translatedChapters: number;
  translatedTips: number;
  sourceChapters: number;
  sourceTips: number;
  corpora: LocaleCorpus[];
}

/** Count translated chapter files against the English corpus, from disk. */
export function countTranslationCoverage(): TranslationCoverage {
  const corpus = countCorpus(SOURCE_CHAPTERS);
  const corpora = countTranslatedCorpora();
  return {
    translatedChapters: corpora.reduce((total, entry) => total + entry.chapters, 0),
    translatedTips: corpora.reduce((total, entry) => total + entry.tips, 0),
    sourceChapters: corpus.chapters,
    sourceTips: corpus.tips,
    corpora,
  };
}

function cell(value: string | null | undefined): string {
  if (value === null || value === undefined || value.trim() === "") return "none";
  return value.replace(/\|/g, "\\|");
}

function mechanism(key: string, usage: KeyUsage): string {
  const parts: string[] = [];
  const domFiles = usage.dom.get(key);
  if (domFiles) parts.push("data-locale-key (" + domFiles.length + " file" + (domFiles.length === 1 ? "" : "s") + ")");
  const ariaFiles = usage.aria.get(key);
  if (ariaFiles) parts.push("data-locale-aria (" + ariaFiles.length + " file" + (ariaFiles.length === 1 ? "" : "s") + ")");
  if (usage.nav.includes(key)) parts.push("data-locale-key via nav item localeKey");
  if (parts.length === 0) {
    const directFiles = usage.direct.get(key);
    if (directFiles) return "direct registry read (" + directFiles.join(", ") + ")";
    return "orphaned: no reference in src/";
  }
  return parts.join(" + ");
}

export function buildCoverageReport(registry: UiStringsRegistry): string {
  const usage = collectKeyUsage();
  const keys = Object.keys(registry.locales[SOURCE_LOCALE].strings).sort();
  const { swapped, directOnly, orphaned } = summarizeUsage(keys, usage);
  const coverage = countTranslationCoverage();
  const translations = coverage.corpora;
  const humanReviewed = SUPPORTED_LOCALES.filter((locale) => registry.locales[locale].review.status === 'human-reviewed');

  const lines: string[] = [];
  lines.push("# Locale UI-string review coverage");
  lines.push("");
  lines.push("Generated by " + BT + "node --experimental-strip-types scripts/verify-locales.ts" + BT + " from " + BT + "data/locales/ui-strings.json" + BT + " (" + BT + "schemaVersion" + BT + " " + String(registry.schemaVersion) + "). The same validator runs in CI. This report proves what the registry claims about review provenance; it is not a review and approves no string.");
  lines.push("");
  lines.push("## Per-locale provenance");
  lines.push("");
  lines.push("| Locale | Keys | Review status | Method | Reviewed by | Reviewed at | Source locale |");
  lines.push("| --- | --- | --- | --- | --- | --- | --- |");
  for (const locale of SUPPORTED_LOCALES) {
    const bundle = registry.locales[locale];
    const review = bundle.review;
    lines.push("| " + locale + " | " + String(Object.keys(bundle.strings).length) + " | " + cell(review.status) + " | " + cell(review.method) + " | " + cell(review.reviewedBy) + " | " + cell(review.reviewedAt) + " | " + cell(review.sourceLocale) + " |");
  }
  lines.push("");
  lines.push("Every locale carries the same " + String(keys.length) + " keys: the validator enforces key parity, non-empty strings, Devanagari where a bundle requires it, and 112 plus 1930 in every " + BT + "emergencyBanner" + BT + ". Only a " + BT + "human-reviewed" + BT + " record may name a reviewer or a date; " + String(humanReviewed.length) + " of " + String(SUPPORTED_LOCALES.length) + " bundles currently claim human review.");
  lines.push("");
  lines.push("## UI key consumption");
  lines.push("");
  lines.push("- Keys swapped by the DOM locale layer (" + BT + "data-locale-key" + BT + " / " + BT + "data-locale-aria" + BT + " in " + BT + "src/" + BT + "): **" + String(swapped.length) + "** of **" + String(keys.length) + "**");
  lines.push("- Keys read directly from the registry outside that swap: **" + String(directOnly.length) + "**");
  lines.push("- Keys consumed by the UI at all: **" + String(swapped.length + directOnly.length) + "** of **" + String(keys.length) + "**");
  lines.push("- Orphaned registry keys (no reference anywhere in " + BT + "src/" + BT + "): **" + String(orphaned.length) + "**" + (orphaned.length > 0 ? ": " + orphaned.map((key) => BT + key + BT).join(", ") : ""));
  lines.push("");
  lines.push("| Key | Referenced by |");
  lines.push("| --- | --- |");
  for (const key of keys) {
    lines.push("| " + BT + key + BT + " | " + mechanism(key, usage) + " |");
  }
  lines.push("");
  lines.push("## Article translation");
  lines.push("");
  lines.push("The locale layer swaps only marked UI strings and never translates article content (" + BT + "src/lib/locale-ui.ts" + BT + "). Counted from chapter files on disk, not from a hand-written total:");
  lines.push("");
  lines.push("chapters translated: " + String(coverage.translatedChapters) + "/" + String(coverage.sourceChapters) + "; tips translated: " + String(coverage.translatedTips) + "/" + String(coverage.sourceTips));
  lines.push("");
  lines.push("- " + BT + "data/en-in/chapters" + BT + ": " + String(coverage.sourceChapters) + " chapter files, " + String(coverage.sourceTips) + " tips.");
  for (const entry of translations) {
    const detail = entry.exists
      ? "counted " + String(entry.chapters) + " chapters, " + String(entry.tips) + " tips"
      : "no " + BT + entry.directory + "/" + BT + " directory; counted 0 chapters, 0 tips";
    lines.push("- " + entry.locale + ": " + detail + ".");
  }
  lines.push("");
  lines.push("A chapter file under " + BT + "data/<locale>/chapters" + BT + " raises the numerator. This count proves what translated content exists; it does not assert that any translation was reviewed.");
  lines.push("");
  lines.push("## Reproduce");
  lines.push("");
  lines.push(BT + "node --experimental-strip-types scripts/verify-locales.ts" + BT + " rewrites this report; add " + BT + "--check" + BT + " to fail when the committed copy is stale.");
  lines.push("");
  return lines.join("\n");
}

function main(): void {
  const registry = JSON.parse(fs.readFileSync(REGISTRY_PATH, "utf8")) as UiStringsRegistry;
  const errors = validateLocaleRegistry(registry);
  if (errors.length > 0) {
    console.error("Locale registry failed review-provenance verification:");
    for (const error of errors) console.error(" - " + error);
    process.exitCode = 1;
    return;
  }
  const keys = Object.keys(registry.locales[SOURCE_LOCALE].strings);
  const usage = collectKeyUsage();
  const unknown = unknownReferencedKeys(keys, usage);
  if (unknown.length > 0) {
    console.error("Locale UI references keys that the registry does not define:");
    for (const key of unknown) console.error(" - " + key);
    process.exitCode = 1;
    return;
  }
  const report = buildCoverageReport(registry);
  if (process.argv.includes("--check")) {
    const committed = fs.existsSync(REPORT_PATH) ? fs.readFileSync(REPORT_PATH, "utf8").replace(/\r\n/g, "\n") : null;
    if (committed === null) {
      console.error(relativeToRoot(REPORT_PATH) + " is missing; run " + BT + "npm run verify:locales" + BT);
      process.exitCode = 1;
      return;
    }
    if (committed !== report) {
      console.error(relativeToRoot(REPORT_PATH) + " is stale; run " + BT + "npm run verify:locales" + BT);
      process.exitCode = 1;
      return;
    }
    console.log("Locale coverage report is current: " + relativeToRoot(REPORT_PATH));
    return;
  }
  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  fs.writeFileSync(REPORT_PATH, report, "utf8");
  console.log("Locale registry verified: " + SUPPORTED_LOCALES.length + " locales, " + keys.length + " keys each");
  for (const locale of SUPPORTED_LOCALES) {
    const review = registry.locales[locale].review;
    console.log(" - " + locale + ": " + review.status + " (reviewedBy " + (review.reviewedBy ?? "none") + ", reviewedAt " + (review.reviewedAt ?? "none") + ")");
  }
  const summary = summarizeUsage(keys, usage);
  console.log(
    "UI keys: " + String(keys.length) +
      " total, " + String(summary.swapped.length) + " swapped by the DOM locale layer," +
      " " + String(summary.directOnly.length) + " read directly," +
      " " + String(summary.orphaned.length) + " orphaned"
  );
  console.log("Coverage report written: " + relativeToRoot(REPORT_PATH));
  const coverage = countTranslationCoverage();
  console.log(
    "chapters translated: " + String(coverage.translatedChapters) + "/" + String(coverage.sourceChapters) +
      "; tips translated: " + String(coverage.translatedTips) + "/" + String(coverage.sourceTips)
  );
}

const invokedDirectly = process.argv[1] ? path.resolve(process.argv[1]) === fileURLToPath(import.meta.url) : false;
if (invokedDirectly) main();
