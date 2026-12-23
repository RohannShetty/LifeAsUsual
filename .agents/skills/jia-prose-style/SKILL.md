---
name: jia-prose-style
description: Use when writing or editing repository prose, UI text, errors, PR bodies, commit messages, or chat replies.
---

# Repository prose style

Use this skill for AGENTS.md, skills, UI copy, error text, PR bodies, commit messages, and repository chat replies.

## Scope

Apply ASD-STE100 to new authored English text in this repository.

Apply it to:

- `AGENTS.md` and `.agents/skills/jia-*`.
- User-facing English UI text and error messages.
- PR bodies, commit messages, and repository chat replies.
- Plans, ledgers, and explanatory prose.

Do not apply it to:

- `source/` and inherited corpus text.
- Hindi, Marathi, or other localized text.
- Quoted source text.
- Frozen historical documents, including `BRIEF.md` and old plans.

## Modes

Use **Strict** for instructions, error messages, gate output, safety text, tool descriptions, and inter-agent briefs.

Use **STE-flavored** for plans, ledgers, PR bodies, commit messages, and explanatory prose.

Load the `asd-ste100` skill for the full rule set. Keep every hedge and scope qualifier. A shorter sentence that turns a hedge into a fact is a new claim, not an edit.

## Structural rules

- Use active voice and simple tenses.
- Write one instruction per sentence.
- Keep instruction sentences under 20 words.
- Keep description sentences under 25 words.
- Do not use semicolons.
- Do not use marketing adjectives.
- Use one term for one thing in a document.
- Do not claim dictionary compliance that the linter cannot verify.

## Linter

The `asd-ste100` skill is a user-level skill outside this repository. Run its structural rule linter on changed Markdown files.

POSIX shell:

```bash
python3 "$HOME/.agents/skills/asd-ste100/scripts/ste-lint.py" <file>
```

PowerShell:

```powershell
python "$env:USERPROFILE\.agents\skills\asd-ste100\scripts\ste-lint.py" <file>
```

The linter does not ship the ASD dictionary. Treat lexical rules as direction, not proof. Quote the standard only where it changes the text.
