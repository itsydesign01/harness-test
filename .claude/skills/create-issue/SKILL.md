---
name: create-issue
description: Create GitHub issue(s) before starting work and add them to the repo's project kanban board, without duplicating existing issues. Uses the project's issue templates, falling back to convention templates. Called by the orchestration coordinator for each task, or directly. Use when the user asks to create an issue, register work on the board, or when an org repo's work is about to start ("이슈 만들어줘", "작업 등록", "보드에 올려줘").
allowed-tools: Bash(bash *preflight.sh:*), Bash(bash *draft.sh:*), Bash(bash *find-duplicates.sh:*), Bash(bash *create-issue.sh:*), Read, Edit, Grep, Glob
---

Create issues only for work that is about to start or that the user asked to register. Never close, reopen, or edit existing issues, and never delete anything. This skill never closes issues (a merged PR closes its issue through `Closes #n`). Report to the user in Korean.

Scripts are in `${CLAUDE_SKILL_DIR}/scripts/`. Run them with `bash`; do not re-derive what they print with separate `gh` calls.

## Step 0 — Preflight

```bash
bash "${CLAUDE_SKILL_DIR}/scripts/preflight.sh"
```

- `org_repo=no`: stop and say so, unless the user explicitly asked for an issue.
- `project_scope=no`: create the issue without the board step and tell the user the command the script printed.
- Board: use the board number the project rules declare. If they declare none, use `board_default`. If there is no `board_default` (none or several linked), ask the user once; skip the board step if they decline.
- Entry column: use the one the project rules declare; otherwise `entry_status_default`.

Read the project's issue rules only where the project defines them (`CLAUDE.md`, `.github/github_rules.md`). For anything the project does not define, read `${CLAUDE_SKILL_DIR}/references/issue-conventions.md`.

## Step 1 — Check for duplicates (required)

```bash
bash "${CLAUDE_SKILL_DIR}/scripts/find-duplicates.sh" "<screen code>" "<feature name>" ...
```

Use screen codes, feature names, and key nouns from the task. When creating several issues, also compare the new tasks with each other.

- Clear match: do not create. Show it and ask whether to reuse its number for the branch and commits (reusing never edits it) or create a new one anyway.
- Only similar: list them with the draft in Step 2 and let the user decide.

## Step 2 — Draft and get approval (required)

Seed one draft per issue. The script uses the project's template of that type and falls back to the convention template in `assets/`:

```bash
bash "${CLAUDE_SKILL_DIR}/scripts/draft.sh" feature   # or bug | task | docs
```

If it exits with code 2, the project has its own templates under other names; pass the one that fits as a path.

Fill the seeded `draft_path` in place, in Korean, from the user's request, the design or spec, and the code. Never invent requirements, Figma links, or screen codes; leave out a section that has no content. The title starts with the printed `title_prefix`, and the labels default to the printed `labels`.

Show the user every issue: title, labels, board column, the full body, and any duplicate candidates. For several issues, show a table (title / labels / column) once, then each body. Wait for explicit approval; apply requested edits and show again.

## Step 3 — Create

For each approved draft:

```bash
bash "${CLAUDE_SKILL_DIR}/scripts/create-issue.sh" "<title>" "<draft_path>" "<labels>" <board> "<entry column>"
```

The script assigns the issue to you, drops labels that do not exist, adds it to the board, and sets the entry column. It never moves items afterward. If `BOARD_STATUS` reports a failure, keep the issue, report it, and do not retry in a loop. Delete the draft files when done. `DRY_RUN=1` shows what would run without creating anything.

## Step 4 — Report

List `#number / title / URL / board column`, and for each the branch suffix (`type/english-description-<number>`) and commit suffix (`(#<number>)`). When called by the orchestration coordinator, return the same list so it can put the numbers in each worker's spec.
