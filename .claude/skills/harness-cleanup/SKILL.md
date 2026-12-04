---
name: harness-cleanup
description: Clean a project repo's own Claude setup (CLAUDE.md, AGENTS.md, .claude/ commands, agents, leftover hooks and skills) after it adopts the synced harness, so only what is specific to the repo stays. Classifies each file and section with evidence, deletes only the rows the repo owner approves, opens a cleanup PR, and reports in the session the shared rules the harness lacks. Runs only when the user invokes /harness-cleanup.
disable-model-invocation: true
allowed-tools: Bash(bash *preflight.sh:*), Bash(git rm:*), Read, Edit, Write, Grep, Glob
---

Remove what the harness now covers or has retired, and keep what only this repo knows. Never delete a row without a cited reason and the owner's approval of that row. Never edit files the harness syncs, `docs/`, `.github/`, or source code. Do not push except through `create-pr`, and do not merge. Do not file issues or post anywhere about what the harness lacks; report it in this session. Report to the user in Korean.

Scripts are in `${CLAUDE_SKILL_DIR}/scripts/`. Do not re-derive what they print with separate commands.

## Step 0 — Preflight

```bash
bash "${CLAUDE_SKILL_DIR}/scripts/preflight.sh"
```

It prints the branch, whether the harness sync has landed (`synced`), the harness items the sync sends to this repo (`item_on=`, from `references/synced-items.txt`, which the sync writes), the files to review (`review=`), hook files still wired in project-owned settings (`wired=`), and the plan file (`plan_path`).

- `synced=no`: stop and tell the user the reason it prints. The harness sync PR must be merged first; without the synced rules there is nothing to compare against.
- `protected=yes`: propose the branch `chore/harness-cleanup` and create it with `git switch -c` only after the user confirms.
- `uncommitted_files` above 0: tell the user and ask whether to continue. Never put those files in the cleanup commits.
- `plan_existing=yes`: a plan from an earlier run is there. Ask whether to start over or continue from it.

## Step 1 — Read the criteria and the harness

Read `${CLAUDE_SKILL_DIR}/references/criteria.md`: the classes, the retired list with what goes with each item, and what does not count as evidence.

Then read what the harness puts in this repo: every file in `.claude/rules/harness/`, and the `SKILL.md` of each `item_on=skills/...`. Only these count as "the harness covers it". Do not use the harness wiki or docs as evidence.

## Step 2 — Classify

Go through every `review=` file.

- Split `CLAUDE.md` and `AGENTS.md` by section (`##`, `###`). Split a section further when its parts fall in different classes.
- Judge by content, never by a file or skill name alone. A file named like a retired or harness item may hold additions only this repo has; split those out.
- Give each row one class from `criteria.md` and its evidence. A row in classes 1–3 without a citation becomes class 6.
- When kept text mentions something you propose to delete (a command, hook, agent, or section), add a row to update that mention and tie it to the deletion row.
- `wired=` lists retired hook files still registered in a settings file. Deleting such a file needs its registration removed in the same change. If the registration is in a file this skill must not edit (the synced `.claude/settings.json` or the personal `.claude/settings.local.json`), keep the file and make the row class 6.

## Step 3 — Plan and approval (required)

Write the plan to `plan_path` (inside `.git/`, never committed), in Korean, one row per unit:

```
| # | 대상 | 분류 | 근거 | 제안 |
| --- | --- | --- | --- | --- |
| 1 | `CLAUDE.md` § 테스트 (L206-221) | 1 하네스가 대신함 | `.claude/rules/harness/testing.md:12-30` | 삭제 |
| 2 | `.claude/agents/checker.md` | 2 폐지 | criteria 폐지 목록: checker | 삭제 |
| 3 | `CLAUDE.md` § 정산 용어 (L40-58) | 5 이 레포 고유 | — | 유지 |
| 4 | `CLAUDE.md` § 필드 오류 (L49-65) | 4 하네스에 없음 | `rules/harness/design-system.md`에 없음 | 유지 + 하네스 보고 |
```

Proposals: `삭제`, `유지`, `유지 + 하네스 보고`, `참조 수정`.

Show the user the plan grouped by proposal, with the path so they can edit it. Point out the rows that were judgment calls (class 6, and any 1–3 row whose match is partial). The owner may change any row; re-read the file before applying. Proceed only on explicit approval. A row the owner leaves undecided stays as `유지`.

## Step 4 — Apply

- Delete files with `git rm`. Remove sections with Edit; drop the heading too when nothing under it remains.
- Update kept mentions of deleted items: remove them, or point to the harness skill or rule that replaced them.
- Keep the wording of domain text. Fix only what the removal breaks: a table of contents or index that lists removed sections, empty headings, dangling "see above" references.
- Change nothing that is not in an approved row.

## Step 5 — Commit and PR

Commit with the `git-commit` skill and open the PR with the `create-pr` skill. If either is not in this repo, stop after Step 4 and tell the user the changes are ready to commit.

Add a "확인 필요" section to the PR, in the `create-pr` format, with a `### 담당자` group: each class 6 row kept for now. `현재`: 유지. `예상`: 미정.

Delete the plan file after the PR is created.

## Step 6 — Report

Report the number of rows per class, `CLAUDE.md` lines before and after, the files deleted, and the PR URL.

Then report the approved `유지 + 하네스 보고` rows under the heading `하네스에 올릴 것`, grouped by topic, so the owner can pass it to the harness maintainers. For each topic:

- **주제**: one line on the shared rule the harness lacks or states differently.
- **위치**: `<file>` § <heading> (L<start>-<end>), one line per place.
- **원문**: a quote of only the part the rule needs.
- **하네스 현재 상태**: `없음`, or the harness `file:line` that says otherwise, quoted.
- **제안**: which harness rule or skill it belongs in, or that the repo's text looks outdated.

Then the next step:

- Rows wait on the harness: leave this skill on (it is on unless `.github/harness.yml` sets `skills/harness-cleanup: false`), and run `/harness-cleanup` again after the harness covers them. A rerun classifies the same content the same way, so those rows become class 1 then.
- Nothing waits: the owner may set `skills/harness-cleanup: false` under `items` in `.github/harness.yml`. The next sync removes this skill. Leaving it on costs nothing: it runs only when invoked.
