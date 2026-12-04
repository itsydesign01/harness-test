# Cleanup Criteria

How to classify what a repo keeps from its own Claude setup once the harness is synced. The retired list below records decisions made by the harness maintainers; nothing else here is a decision about this repo.

## Classes

| Class | Means | Evidence | Proposal |
| --- | --- | --- | --- |
| 1 하네스가 대신함 | A harness file in this repo says the same thing or more | `file:line` in `.claude/rules/harness/` or a synced harness skill | 삭제 |
| 2 폐지 | Listed under "Retired" below, or exists only to serve a retired item | the retired entry | 삭제 |
| 3 도구·코드가 알려줌 | A tool in this repo enforces it (ESLint, tsc, Prettier, commitlint, CI), or the code answers it (folder listings, script lists, versions from `package.json`) | the config line, script, or file | 삭제 |
| 4 하네스에 없음 | Applies to any repo on this stack rather than to this repo's domain, and no harness file covers it | the harness file that is silent on it | 유지 + 하네스 보고 |
| 5 이 레포 고유 | True only for this repo: domain terms, business rules, screens and flows, external services, team agreements, deliberate exceptions to a harness rule | — | 유지 |
| 6 확인 필요 | Fits none clearly, or a class 1–3 row without a citation | — | 유지 (owner decides) |

- **Partial cover**: only the sentences the harness file covers are class 1. Classify the rest on its own.
- **Contradiction**: when the repo's text says something different from a harness rule, it is not class 1. If the text gives a reason tied to this repo, it is class 5. Otherwise make it class 6 and quote both sides, so the owner can choose: keep it as an exception (5), delete it as outdated (1), or report that the harness is wrong (4).
- **Generic advice** with nothing company- or repo-specific ("write readable code"): class 6, proposal `삭제`, reason "사내·레포 규칙 아님". It stays unless the owner approves the deletion.
- **Links** from `CLAUDE.md` to the repo's `docs/` or README: keep them with the section they belong to. Human-facing docs are out of scope.

## Retired

Find these by reading content, not names: a repo may have renamed, edited, or extended them. When a repo added its own content to a retired file, split that content out and classify it on its own.

| Item | Why | Goes with it |
| --- | --- | --- |
| `checker` agent (verdict-only checker) | What software can verify is not re-checked by an agent; the harness hooks run ESLint, Prettier, tsc and tests on every edit | "Definition of Done" sections in the `design`, `logic` and `connect-api` commands; step gates and re-verdict loops in workflows |
| `code-reviewer` agent; CI code review by `claude-code-action` described in `CLAUDE.md` | Code quality is enforced by tools, not agent review | Automatic review and `/simplify` steps in the `design`, `logic` and `connect-api` commands; the CI review section of `CLAUDE.md`. The workflow file in `.github/` is out of scope: mention it in the report if it still exists |
| `smoke` agent, `verify-smoke` command | Runtime smoke checks retired; screen checks are the `verify-screen` skill, run on request | Runtime items in "Definition of Done"; smoke rules for the checker; smoke steps in workflows |
| `.claude/hooks/quality-check.js`, `.claude/hooks/stop-gate.js` | Replaced by the harness hooks (`hooks/dispatcher` with the eslint, prettier, ts-check and vitest modules) | Their registration in settings; mentions in `CLAUDE.md` and commands; `CLAUDE.md` rubrics and sync contracts that check these files (for example a `shasum` of `stop-gate.js`) |
| `build-feature`, `review-loop` and `maintain` commands; `.claude/workflows/*.js`; `.claude/loop.md` | Automation and maintenance loops retired | Mentions in `CLAUDE.md` and other commands |
| `review`, `plan` and `feature` commands | `/plan` is the built-in plan mode; review is done by tools; where features go is a rule in `CLAUDE.md` or the harness `architecture` rule | — |
| `tailwind-css-patterns` skill and `skills-lock.json` | External skill the harness does not need | — |
| Dated mistake logs (for example "반복되는 실수" in `CLAUDE.md`) | The harness keeps no failures as prose; a recurring failure becomes a check or a rule change | Check each entry: class 3 if a check in this repo now catches it, class 1 if a harness file covers it, class 5 if it concerns this repo's domain. Only the rest is retired |

## Not retired

These stay in the repo. Remove from them only what goes with a retired item, and what a harness file covers.

- `test-writer` agent. Its test-writing rules overlap the harness `testing` rule.
- Not decided yet: whether the `connect-api` command is replaced by the `connect-api` skill. Make it class 6.
- Not decided yet: when the `design` and `logic` commands are replaced by the `build-screen` skill. Make each whole command class 6, including the parts `build-screen` covers.

## Not evidence

- A matching file, command, or skill name.
- The harness wiki or docs, or this file's wording alone, for class 1. Cite the harness file in this repo.
- "Same as the boilerplate" or "probably outdated".
