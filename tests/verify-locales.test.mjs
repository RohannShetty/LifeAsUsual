import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateLocaleRegistry } from "../src/lib/locales.ts";
import { buildCoverageReport, countCorpus, countTranslatedCorpora, unknownReferencedKeys } from "../scripts/verify-locales.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SHIPPED = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "locales", "ui-strings.json"), "utf8"));

function registry() {
  return structuredClone(SHIPPED);
}

function errorsAfter(mutate) {
  const reg = registry();
  mutate(reg);
  return validateLocaleRegistry(reg);
}

function assertError(errors, fragment) {
  assert.ok(
    errors.some((error) => error.includes(fragment)),
    "expected an error containing " + JSON.stringify(fragment) + "; received:\n" + errors.join("\n")
  );
}

test("shipped registry is valid and claims no human review", () => {
  assert.deepEqual(validateLocaleRegistry(SHIPPED), []);
  assert.equal(SHIPPED.schemaVersion, 2);
  assert.equal(SHIPPED.locales["en-IN"].review.status, "source");
  for (const locale of ["hi-IN", "mr-IN"]) {
    const review = SHIPPED.locales[locale].review;
    assert.equal(review.status, "unverified", locale + " must not claim review");
    assert.equal(review.reviewedBy, null, locale + " must not name a reviewer");
    assert.equal(review.reviewedAt, null, locale + " must not claim a review date");
    assert.equal(review.sourceLocale, "en-IN", locale + " must name its source locale");
  }
  assert.equal(Object.keys(SHIPPED.locales["en-IN"].strings).length, 25);
});

test("old schemaVersion is rejected", () => {
  const errors = errorsAfter((reg) => {
    reg.schemaVersion = 1;
  });
  assertError(errors, "schemaVersion");
});

test("a review block is required per locale", () => {
  const errors = errorsAfter((reg) => {
    delete reg.locales["hi-IN"].review;
  });
  assertError(errors, "Locale hi-IN is missing review provenance");
});

test("human-reviewed without a named reviewer is rejected", () => {
  const errors = errorsAfter((reg) => {
    Object.assign(reg.locales["hi-IN"].review, {
      status: "human-reviewed",
      method: "a named reviewer checked every string",
      reviewedBy: null,
      reviewedAt: "2026-12-01",
    });
  });
  assertError(errors, "Locale hi-IN review.reviewedBy is required");
});

test("human-reviewed requires an ISO review date", () => {
  const errors = errorsAfter((reg) => {
    Object.assign(reg.locales["mr-IN"].review, {
      status: "human-reviewed",
      method: "a named reviewer checked every string",
      reviewedBy: "A. Reviewer",
      reviewedAt: "01-12-2026",
    });
  });
  assertError(errors, "Locale mr-IN review.reviewedAt must be an ISO date");
});

test("a draft must not carry a reviewer or a review date", () => {
  const errors = errorsAfter((reg) => {
    Object.assign(reg.locales["hi-IN"].review, {
      reviewedBy: "A. Reviewer",
      reviewedAt: "2026-12-01",
    });
  });
  assertError(errors, "Locale hi-IN review.reviewedBy must be null");
  assertError(errors, "Locale hi-IN review.reviewedAt must be null");
});

test("only en-IN may claim the source status", () => {
  const errors = errorsAfter((reg) => {
    reg.locales["hi-IN"].review.status = "source";
    reg.locales["hi-IN"].review.sourceLocale = null;
  });
  assertError(errors, "Locale hi-IN review.status 'source' is only allowed for en-IN");
});

test("an unknown review status is rejected", () => {
  const errors = errorsAfter((reg) => {
    reg.locales["mr-IN"].review.status = "certified";
  });
  assertError(errors, "Locale mr-IN review.status must be one of");
});

test("dropping 112 or 1930 from an emergency banner is rejected", () => {
  const no1930 = errorsAfter((reg) => {
    reg.locales["mr-IN"].strings.emergencyBanner = "Emergency in India: call 112.";
  });
  assertError(no1930, "Locale mr-IN emergencyBanner must preserve 112 and 1930");
  const no112 = errorsAfter((reg) => {
    reg.locales["hi-IN"].strings.emergencyBanner = "Cyber fraud: call 1930.";
  });
  assertError(no112, "Locale hi-IN emergencyBanner must preserve 112 and 1930");
});

test("a Devanagari string must keep Devanagari script", () => {
  const errors = errorsAfter((reg) => {
    reg.locales["hi-IN"].strings.navHome = "Home";
  });
  assertError(errors, "Locale hi-IN key navHome must contain Devanagari script");
});

test("key drift between locales is rejected", () => {
  const errors = errorsAfter((reg) => {
    reg.locales["hi-IN"].strings.navExtra = "अतिरिक्त";
    delete reg.locales["mr-IN"].strings.navGuides;
  });
  assertError(errors, "Locale mr-IN is missing key: navGuides");
  assertError(errors, "Locale hi-IN has key not present in en-IN: navExtra");
});

test("coverage report proves translation counts from chapter files", () => {
  const report = buildCoverageReport(SHIPPED);
  const corpus = countCorpus(path.join(ROOT, "data", "en-in", "chapters"));
  const translations = countTranslatedCorpora();
  const translatedChapters = translations.reduce((total, entry) => total + entry.chapters, 0);
  const translatedTips = translations.reduce((total, entry) => total + entry.tips, 0);
  const expected = "chapters translated: " + translatedChapters + "/" + corpus.chapters +
    "; tips translated: " + translatedTips + "/" + corpus.tips;
  assert.ok(report.includes(expected), "report must state counts derived from files: " + expected);
  assert.ok(corpus.chapters > 0 && corpus.tips > 0, "the English corpus must exist on disk");
  assert.match(report, /\| en-IN \| \d+ \| source \|/);
  assert.match(report, /\| hi-IN \| \d+ \| unverified \|/);
  assert.match(report, /\| mr-IN \| \d+ \| unverified \|/);
  const consumed = /Keys consumed by the UI at all: \*\*(\d+)\*\* of \*\*(\d+)\*\*/.exec(report);
  const orphaned = /Orphaned registry keys[^\n]*\*\*(\d+)\*\*/.exec(report);
  assert.ok(consumed && orphaned, "report must state consumed and orphaned key counts");
  assert.equal(Number(consumed[1]) + Number(orphaned[1]), Number(consumed[2]), "consumed plus orphaned keys must equal the registry size");
});

test("a key referenced in src/ but absent from the registry is reported", () => {
  // The DOM swap skips an undefined key silently, so this is the only signal.
  const keys = ["navHome", "draftNotice"];
  const usage = {
    dom: new Map([["navHome", ["src/a.astro"]], ["ghostKey", ["src/b.astro"]]]),
    aria: new Map([["typoKey", ["src/c.astro"]]]),
    nav: ["navIndia"],
    direct: new Map([["draftNotice", ["src/d.ts"]]]),
  };
  assert.deepEqual(unknownReferencedKeys(keys, usage), ["ghostKey", "navIndia", "typoKey"]);
  assert.deepEqual(
    unknownReferencedKeys(keys, { dom: new Map(), aria: new Map(), nav: [], direct: new Map() }),
    [],
  );
});
