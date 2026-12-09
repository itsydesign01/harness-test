---
name: git-commit
description: Create Git commits by splitting changes into logical units. Follows the project's commit rules (commitlint, github_rules.md, CLAUDE.md, etc.) when present and fills any item the project does not define with convention rules. Use when the user asks to commit, split commits, or commit changes ("커밋해줘", "커밋 나눠서 해줘", "변경사항 커밋").
allowed-tools: Bash(bash *preflight.sh:*), Bash(bash *commit.sh:*), Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(git checkout -b:*), Bash(git switch -c:*), Read, Write, Grep, Glob
---

Do not push, create PRs, merge branches, use `--no-verify` or `--amend`, or create/edit rule documents. If rules conflict, report it instead of picking one. Report to the user in Korean.

Scripts are in `${CLAUDE_SKILL_DIR}/scripts/`. Do not re-derive what they print with separate git commands.

## Step 0 — Preflight and rules

```bash
bash "${CLAUDE_SKILL_DIR}/scripts/preflight.sh"
```

It prints the branch, protection, `org_repo`, `issue_from_branch`, every existing `rule_source`, the staged/unstaged/untracked files, files to `exclude`, `msg_path`, and recent subjects.

Use the project's rules from the listed `rule_source` files; for every item they do not define, use `${CLAUDE_SKILL_DIR}/references/commit-conventions.md`. Read `${CLAUDE_SKILL_DIR}/references/rule-resolution.md` only when two sources disagree or a project document looks like an older copy of the conventions. Tell the user the result once, in one line, e.g.:

```
적용 규칙: commitlint.config.mjs(타입·길이) + .github/github_rules.md(이슈 번호) / 나머지 기본 규칙
```

## Step 1 — Branch

If `protected=yes`, do not commit. Propose a branch name following the branch rule (convention `type/english-kebab-description-issuenumber`) and create it with `git switch -c <name>` only after the user confirms. When nothing has been changed yet, branch from the up-to-date base instead (`git fetch origin <base>` then `git switch -c <name> origin/<base>`); with changes already in the working tree, branch from the current HEAD and say so.

## Step 2 — Split the changes

1. Review the changes with `git diff` and `git diff --staged`.
2. Never commit `exclude=` files; tell the user about them. A `.gitignore` change goes in only when the user asked for it (team-owned file); otherwise ask.
3. Group the changes into logical units. Test: "Would reverting only this commit make sense?" If one file mixes units, ask the user how to split it; do not partially stage on your own.
4. If files are already staged, treat them as the user's intended group and ask whether to commit that group first.

## Step 3 — Message

Use the resolved format. Convention:

```
type: description (#issue)

(optional) body: "what" and "why", not "how"
```

- **Type**: only from the resolved type list. Never invent one.
- **Subject**: Korean, no trailing period, within the length limit (convention: 50 characters).
- **Issue number**: org repos only (`org_repo=yes`), unless the project's own rules require one elsewhere. Use the number the user gave; otherwise `issue_from_branch`; otherwise ask once, and omit it if the answer is "none". In other repos, omit it without asking.
- **Body**: only when the subject alone does not convey the reason.
- **Trailers** (`Co-Authored-By`, etc.): only when the project rules or the user say so.

## Step 4 — Commit

For each group, write the message to `msg_path`, then:

```bash
bash "${CLAUDE_SKILL_DIR}/scripts/commit.sh" "<msg_path>" <file1> <file2> ...
```

The script stages exactly the named files and commits them. It refuses protected branches, `.`/`-A`, sensitive files, and files staged earlier that are not in the list. If a hook fails: a message-rule violation means fix the message and run again; a code problem (lint, type error) means stop and report it. Never bypass the hook.

## Step 5 — Report

```bash
git log --oneline -n <number of commits>
```

Report the commits created and the source of each applied rule. Do not push.
