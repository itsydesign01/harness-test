---
name: create-pr
description: Create a GitHub pull request for the current branch. Follows the project's PR template and rules when present (.github/pull_request_template.md, github_rules.md, CLAUDE.md), fills gaps with conventions, and layers a structured "additional info" block on top of the template with what the reviewer needs to read (Figma nodes, out-of-scope TODOs, verification, changes to shared files) plus a separate checklist of items needing confirmation. Use when the user asks to open a PR ("PR 올려줘", "PR 만들어줘").
allowed-tools: Bash(bash *preflight.sh:*), Bash(bash *create-pr.sh:*), Bash(git *:*), Bash(gh pr comment:*), mcp__ax-portal__list_projects, mcp__ax-portal__search_documents, mcp__ax-portal__search_portal, mcp__ax-portal__get_document, Read, Write, Grep, Glob
---

Open a PR only when the user has asked for one. Do not merge, do not use force push, and do not create or edit rule documents. Report to the user in Korean.

## Layering principle

The project's PR template is the base and stays intact. Anything the reviewer needs that the template does not already ask for is **layered on top of it**, never replacing or reordering the template's sections. The layered content goes into the template's "추가 사항 및 정보" (additional information) section, structured as in Step 3, followed by a separate "확인 필요" checklist section. If the template has no "추가 사항 및 정보" section, add one with that name after the template's last content section and before any template checklist.

Template headings may start with an emoji (e.g. `## ℹ️ 추가 사항 및 정보`). Match sections by their text and ignore a leading emoji. Keep the template's own headings exactly as written, emoji included. Sections this skill adds ("확인 필요", "관련 이슈") are written without an emoji.

## Step 0 — Preflight and resolve the rules (required)

Run the preflight script first. It prints the facts below as `key=value` lines, so do not re-derive them with separate git commands. Its only write is seeding the draft file inside `.git/` with the body skeleton (Step 4):

```bash
bash "${CLAUDE_SKILL_DIR}/scripts/preflight.sh"
```

`branch`, `protected`, `origin_owner`, `org_repo`, `default_branch`, `rule_source` (every rule file that exists), `uncommitted_files`, `draft_path`, `draft_seeded_from`, `pushed`, `gh`, `existing_pr`.

Use the project's PR rules from the `rule_source` files the script listed (the PR section of `github_rules.md` or `CONTRIBUTING.md`, and PR-related parts of `CLAUDE.md`, `AGENTS.md`, `.claude/rules/**`): title format, required body items, base branch, size. For every item they do not define, read `${CLAUDE_SKILL_DIR}/references/pr-conventions.md`. The body skeleton is already handled by the preflight (Step 4). User instructions in the conversation override all documents. Tell the user which sources you applied, in one line.

## Step 1 — Judge the preflight result

1. `protected=yes`: stop. Never open a PR from a protected branch.
2. `gh` is not `ready`: stop and tell the user.
3. `existing_pr` is an OPEN PR: tell the user and stop (the create script also refuses a second open PR).
4. Base branch: use the project rule. If the user named one (including an unmerged prerequisite branch), use that. Otherwise use `dev`; if origin has no `dev`, ask the user. Confirm with the user when it is ambiguous. `main` takes release PRs only: if the base would be `main` for any other PR, stop and tell the user.
5. `uncommitted_files` above 0: tell the user; do not commit unless asked (use `git-commit` for that).
6. If the project rules require checks before a PR (build, merge latest base), report whether they were done. Do not run long builds unless the user asks or the rules require it.

The create script pushes the branch (never with force); do not push separately.

## Step 2 — Collect the reviewer information

Gather material for each block in Step 3 from:

- the user's messages in this conversation
- worker reports, `ask` threads, and notes left during the work (when invoked by or for an orchestrated worker)
- the diff and commit log: assumed values, TODOs, mock data left in place, API fields not yet provided, shared files touched, the checks that were actually run

Items you found yourself are suggestions until the user confirms them in the draft (Step 5). Never invent items or results: only report checks that were actually run, and omit any block that has no content.

## Step 3 — The structured additional information

Write it in Korean as a nested list under the template's "추가 사항 및 정보" section. Use these blocks in this order and omit empty ones:

1. **Figma**: node IDs per screen/state, plus a one-line note when the design has limits (e.g. only one desktop size, so mobile follows the existing list pattern).
2. **기획**: per screen, the screen ID (`SCR-…`) and the feature (`FUNC-…`) and requirement (`REQ-…`) IDs it implements, looked up as `.claude/skills/build-screen/references/planning-docs.md` says, from the Figma nodes or screen codes. Omit the block when that file is missing, the project has no planning documents in AX Portal, or AX Portal is not connected. Never guess an ID.
3. **범위 밖 (TODO)**: what is intentionally not done in this PR (APIs not wired, handlers left empty, mock keys to replace), each with the follow-up condition.
4. **검증**: what was run and its result (type check, lint, per-commit pass, code review findings and how they were handled), and what was skipped (e.g. runtime check).
5. **참고 (범위 밖 기존 이슈)**: pre-existing problems noticed but not fixed here. A problem fixed or worked around without knowing its cause goes here too, marked `미파악`, with what was observed.
6. **기존 파일 변경**: changes to shared or existing files that other screens/services rely on. State why (e.g. a branch added only for this service) and list each file with its one-line change.

**확인 필요 is not a bullet in this block.** It is its own `##` section placed right after "추가 사항 및 정보", managed as a checklist (see below).

### The "확인 필요" section

Things that need someone's confirmation are tracked as a checklist so they can be ticked off as they are resolved. Use exactly four levels:

```
## 확인 필요              ← section heading
### <who confirms>        ← group heading: 디자인 / 백엔드 / 기획 (omit empty groups)
- [ ] <one-line item>     ← checklist item
  - <detail>              ← indented detail bullets
```

- **Item line**: one line stating what is unclear, missing, or differs between sources, with the screen or file name.
- **Detail bullets**: exactly two, in this order, so the outcome can be compared against the expectation:
  - `현재`: what this PR does now (the temporary behavior).
  - `예상`: what is expected once it is confirmed, naming the file and the one-line change when a config change resolves it. If the expected outcome is unknown, write `미정`.
- Group by who must confirm, not by screen. Add a group heading for any other party the user names.
- Differences between the planning documents and the design or the implementation, and `[확인필요]` items in the planning documents that this PR works around, go under 기획.
- Always write items unchecked (`- [ ]`). Never tick an item yourself.
- If there are no items, omit the whole section.

### Marking resolution without editing the PR

The body is written once and not rewritten as items get resolved. Resolution is shown in two ways:

- **Checkbox**: when an item is reflected, someone with write access ticks its box in the GitHub UI (one click). The PR list shows the progress (e.g. `2/3`). Do not rewrite the body to change an item's text.
- **Comment**: the resolver (or you, when the user relays the result) replies with a PR comment, one per resolved item, in the form of `assets/resolution-comment.md`.

When the user tells you an item was resolved and asks you to record it, fill that form into a file and post it with `gh pr comment <number> --body-file <file>`. Do not tick checkboxes or edit the PR body yourself.

An example of the layered content (the additional-info blocks plus the "확인 필요" section) is in `assets/additional-info-example.md`. Read it when writing these blocks for the first time in a session; the template's own "추가 사항 및 정보" heading is not part of it and stays as the template has it.

## Step 4 — Write the draft locally

The preflight already put the body skeleton in the local draft file (`draft_path`, inside `.git/`, so it can never be committed): the project's PR template if there is one, otherwise the convention template `assets/pr-template.md`, with HTML comments removed. Fill that file in place instead of rewriting the template; read it, then edit section by section. If `draft_seeded_from` says an existing draft was kept, it may be the user's edited draft or a leftover from an earlier PR: check with the user before reusing it. If it says several templates exist, choose the one that fits and copy it in. Decide the title at the same time.

- **Title**: follow the resolved rules. The convention is the same format as commit subjects (`type: 설명`).
- **Body**: the template's sections filled in Korean from the diff, with the structured additional information (Step 3) layered on top. Do not check template checklist items you did not verify.
- **Issue link / closing** (`Closes #n`): if the project's own rules or PR template say how to link or close issues (e.g. never put `Closes` in the body, or close manually), follow them. Only when the project is silent, use the convention in `pr-conventions.md`, which applies to org repos (`org_repo=yes`) when an issue number is known. In any other repo, omit it.
- **Prerequisite PRs**: if this branch depends on another branch's PR being merged first, write the order in the body.
- Do not mention or request specific reviewers in the body.

Never pass the body as a command-line argument; it always goes through the file.

## Step 5 — Show the draft and get approval (required)

Never create the PR before the user has seen the draft.

1. Show the user, in the conversation: the **title**, the **base branch**, and the **full body** exactly as it will be posted, plus the draft file path so they can edit it directly.
2. Say which parts you inferred rather than confirmed (the items from your own diff findings), so they can be corrected.
3. Wait for the user's answer. If they request changes, edit the draft file, show the revised result, and ask again. The user may also edit the file themselves; re-read it before creating.
4. Proceed only on explicit approval.

## Step 6 — Create

Run the script with the approved draft:

```bash
bash "${CLAUDE_SKILL_DIR}/scripts/create-pr.sh" "<title>" "<draft_path>" "<base>" ["<label>"] ["<assignee>"] ["<reviewer>"]
```

- The script refuses protected head branches and a missing base, skips creation if an open PR already exists (prints `ALREADY_EXISTS=<url>`), pushes the branch without force, creates the PR, and prints `PR_URL=<url>`.
- Label, assignee and reviewer: pass each only if the project's rules or the user specify it (e.g. rules that say the author assigns themself → `@me`; rules that name reviewers). Pass `""` to skip an earlier one. A label is matched to the repo's labels, also when the repo prefixes it with an emoji (`feature` → `✨ feature`); a label with no match is dropped, never created. Draft status is not handled by the script.
- Delete the draft file after the PR is created.
- `DRY_RUN=1` prints the resolved head, base, label, assignee and reviewer without pushing or creating; use it when the user wants a check first.

## Step 7 — Report

Give the user the PR URL, the base branch, the sources of the applied rules, and how many items each block of the additional information contains.
