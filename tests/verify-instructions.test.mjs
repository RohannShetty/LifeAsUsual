import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { instructionDriftErrors, JIA_SKILLS } from '../scripts/verify-instructions.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function write(root, rel, text) {
  const target = path.join(root, rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, text);
}

function skillText(skill) {
  return '---\nname: ' + skill + '\ndescription: Use when testing the instruction guard.\n---\n\n# ' + skill + '\n';
}

function makeFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lah-instructions-'));
  const skillLinks = JIA_SKILLS.map((skill) => '- [' + skill + '](.agents/skills/' + skill + '/SKILL.md)').join('\n');
  write(root, 'AGENTS.md', '# Contract\n\ndocs/india-first-roadmap.md\n\nThis is a legacy corpus.\n\nUse PLAN.md and keep `source/` intact. Load `asd-ste100`.\n\n' + skillLinks + '\n');
  write(root, '.cursor/rules/project.mdc', 'Follow AGENTS.md, docs/india-first-roadmap.md, and .agents/skills/.\n');
  write(root, 'PLAN.md', '### P0.3\n\n### P9\n');
  write(root, 'BRIEF.md', '**Status and scope note**\n\ninherited English edition\n\nPLAN.md\n\npresented as a translation\n');
  write(root, 'docs/india-first-roadmap.md', '# India-first roadmap\n');
  write(root, 'docs/maintenance.md', 'See docs/review-status.md and jia-verify-change.\n');
  write(root, 'docs/review-status.md', '# Review status vocabulary\n');
  for (const skill of JIA_SKILLS) {
    write(root, '.agents/skills/' + skill + '/SKILL.md', skillText(skill));
  }
  return root;
}

test('current repository passes the instruction drift guard', () => {
  assert.deepEqual(instructionDriftErrors(repoRoot), []);
});

test('a complete minimal fixture passes the instruction drift guard', (t) => {
  const root = makeFixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  assert.deepEqual(instructionDriftErrors(root), []);
});

test('a skill without YAML frontmatter fails the guard', (t) => {
  const root = makeFixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  write(root, '.agents/skills/jia-prose-style/SKILL.md', '# Missing frontmatter\n');
  const errors = instructionDriftErrors(root);
  assert.ok(errors.some((error) => error.includes('missing YAML frontmatter')));
});

test('a skill link without the .agents prefix fails the guard', (t) => {
  const root = makeFixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const agents = fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8');
  write(root, 'AGENTS.md', agents.replaceAll('.agents/skills/', 'skills/'));
  const errors = instructionDriftErrors(root);
  assert.equal(errors.length, JIA_SKILLS.length);
  assert.ok(errors.every((error) => error.includes('must link the full path')));
});

test('jia-seo-audit is registered with valid frontmatter', () => {
  assert.ok(JIA_SKILLS.includes('jia-seo-audit'));
  const skillPath = path.join(repoRoot, '.agents/skills/jia-seo-audit/SKILL.md');
  assert.ok(fs.existsSync(skillPath), 'missing jia-seo-audit SKILL.md');
  const text = fs.readFileSync(skillPath, 'utf8');
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
  assert.ok(frontmatter, 'missing YAML frontmatter');
  assert.match(frontmatter[1], /^name:\s*jia-seo-audit\s*$/m);
  assert.match(frontmatter[1], /^description:\s*Use when\s+\S.+/m);
});
