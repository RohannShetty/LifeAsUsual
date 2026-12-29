#!/usr/bin/env node
/**
 * Instruction drift guard (PLAN.md P0.6).
 *
 * The India-first contract lives in AGENTS.md, PLAN.md, BRIEF.md, and
 * .cursor/rules/project.mdc. A later edit can quietly restore the old
 * English-only translation product, or delete the lineage that tells a
 * reader which document wins. These are cheap deterministic assertions:
 * the documents must exist, must name the India-first authority, and the
 * two that carry inherited-edition rules must keep their scope statement.
 * AGENTS.md must also link the on-demand jia-* skills, and each skill must
 * keep usable YAML frontmatter.
 *
 * This checks structure, not editorial truth. It cannot tell whether a
 * claim is correct and it is not a substitute for review.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const JIA_SKILLS = [
  'jia-editorial-safety',
  'jia-legacy-corpus',
  'jia-localization',
  'jia-privacy-a11y',
  'jia-verify-change',
  'jia-prose-style',
  'jia-release-ops',
  'jia-seo-audit',
];

export function instructionDriftErrors(root = process.cwd()) {
  const failures = [];

  function read(rel) {
    try {
      return readFileSync(path.join(root, rel), 'utf8');
    } catch {
      failures.push('Missing required instruction file: ' + rel);
      return '';
    }
  }

  function requireMatch(rel, text, pattern, description) {
    if (!pattern.test(text)) failures.push(rel + ': ' + description);
  }

  function requireSkill(skill) {
    const rel = '.agents/skills/' + skill + '/SKILL.md';
    let text = '';
    try {
      text = readFileSync(path.join(root, rel), 'utf8');
    } catch {
      failures.push('Missing required instruction file: ' + rel);
      return;
    }
    if (!text.trim()) {
      failures.push(rel + ': skill file is empty');
      return;
    }
    const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
    if (!frontmatter) {
      failures.push(rel + ': missing YAML frontmatter');
      return;
    }
    if (!new RegExp('^name:\\s*' + skill + '\\s*$', 'm').test(frontmatter[1])) {
      failures.push(rel + ': frontmatter name must be ' + skill);
    }
    if (!/^description:\s*Use when\s+\S.+/m.test(frontmatter[1])) {
      failures.push(rel + ': frontmatter description must start with "Use when"');
    }
  }

  const agents = read('AGENTS.md');
  requireMatch('AGENTS.md', agents, /india-first-roadmap\.md/, 'must name docs/india-first-roadmap.md as the approved direction');
  requireMatch('AGENTS.md', agents, /legacy corpus/i, 'must say the inherited edition is a legacy corpus');
  requireMatch('AGENTS.md', agents, /\bPLAN\.md\b/, 'must name PLAN.md as the work queue');
  requireMatch('AGENTS.md', agents, /\bsource\//, 'must state the source submodule boundary');
  requireMatch('AGENTS.md', agents, /asd-ste100/, 'must name the asd-ste100 prose skill');
  for (const skill of JIA_SKILLS) {
    requireMatch(
      'AGENTS.md',
      agents,
      new RegExp('\\(\\.agents/skills/' + skill + '/SKILL\\.md\\)'),
      'must link the full path for ' + skill
    );
    requireSkill(skill);
  }

  const cursorRules = read('.cursor/rules/project.mdc');
  requireMatch('.cursor/rules/project.mdc', cursorRules, /AGENTS\.md/, 'must point to AGENTS.md');
  requireMatch('.cursor/rules/project.mdc', cursorRules, /india-first-roadmap\.md/, 'must name docs/india-first-roadmap.md');
  requireMatch('.cursor/rules/project.mdc', cursorRules, /\.agents\/skills\//, 'must point to .agents/skills/');
  requireMatch('docs/india-first-roadmap.md', read('docs/india-first-roadmap.md'), /India-first/i, 'must describe the India-first direction');

  const plan = read('PLAN.md');
  requireMatch('PLAN.md', plan, /### P0\.3/, 'must keep the P0.3 checklist heading');
  requireMatch('PLAN.md', plan, /### P9/, 'must keep the P9 phase');

  const brief = read('BRIEF.md');
  requireMatch('BRIEF.md', brief, /\*\*Status and scope[^*]*\*\*/, 'must keep its status-and-scope banner');
  requireMatch('BRIEF.md', brief, /inherited English edition/i, 'must scope itself to the inherited English edition');
  requireMatch('BRIEF.md', brief, /\bPLAN\.md\b/, 'must point at PLAN.md as the governing plan');
  requireMatch('BRIEF.md', brief, /presented as a translation/i, 'must limit fidelity rules to content presented as a translation');

  const maintenance = read('docs/maintenance.md');
  requireMatch('docs/maintenance.md', maintenance, /docs\/review-status\.md/, 'must point to docs/review-status.md');
  requireMatch('docs/maintenance.md', maintenance, /jia-verify-change/, 'must point to jia-verify-change');
  read('docs/review-status.md');

  return failures;
}

function cli() {
  const failures = instructionDriftErrors(process.cwd());
  if (failures.length > 0) {
    console.error('Instruction drift guard failed:');
    for (const failure of failures) console.error('  - ' + failure);
    process.exit(1);
  }
  console.log('Instruction drift guard passed: 5 documents and ' + JIA_SKILLS.length + ' skills intact.');
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath && invokedPath === fileURLToPath(import.meta.url)) {
  cli();
}
