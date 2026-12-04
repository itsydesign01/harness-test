# Commit Rule Resolution

## Principle

**Project rules > conventions**, merged **per item**, not per document.

Example: if the project's commitlint defines only the type list and says nothing about issue numbers, follow commitlint for types and the conventions for issue numbers.

Instructions the user gives directly in the conversation (e.g. "no issue number", "no Co-author") override every document.

## Search order (highest priority first)

Skip locations that do not exist. Never create a missing document.

| Rank | Location | Why |
|---|---|---|
| 1 | **Machine-checked config**: `commitlint.config.*`, `.commitlintrc*`, the `commitlint` key in `package.json`, `.husky/commit-msg` | Violations fail the commit. Items this config enforces (type list, length, trailing period, etc.) win over documents |
| 2 | **Project collaboration docs**: `.github/github_rules.md` (or `.github/workflows/github_rules.md`), `CONTRIBUTING.md` | Rules the team wrote into the repo |
| 3 | **Project instructions**: Git/commit/branch sections of `CLAUDE.md`, `AGENTS.md`, `.claude/rules/**` | Rules the repo owner gave the AI (skip re-reading if already loaded in context) |
| 4 | **Conventions**: `${CLAUDE_SKILL_DIR}/references/commit-conventions.md` | Used for anything ranks 1-3 do not define |

`scripts/preflight.sh` lists every source above that exists in the repo (`rule_source=`).

## Items to check

| Item | Examples |
|---|---|
| Message format | `type: description`, `type(scope): description` |
| Type list | 13 convention types; the project may extend or shrink it |
| Issue number | required / optional / not used; position (`(#12)`). The convention applies only to org repos (`org_repo=yes`); otherwise not used |
| Subject length, trailing period, language | 50 chars, no period, Korean |
| Body allowed | the conventions allow it |
| Protected branches and branch naming | no direct commits to `main`/`dev`, `feat/description-issue` |
| Trailers | `Co-Authored-By` allowed or forbidden |

## When a project document is an older or modified version of the conventions

The repo's own copy is the project rule even if it differs from the conventions. If its format has no issue number, do not add one.

## Conflict handling

- **Machine-checked config vs. document**: follow the config for items it enforces. Note the mismatch in one line in the final report.
- **Same-rank documents conflict** (e.g. `CLAUDE.md` and `github_rules.md` list different types): do not pick one. Show both sources (file:line) and ask the user. Commits unrelated to the conflict may proceed.
- **Item not documented anywhere, inferred from recent history (`git log --oneline -20`)**: state that it is an "inferred convention". History never outranks the conventions; use it as reference only.
