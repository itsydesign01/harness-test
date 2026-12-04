---
name: orca-orchestration
description: Coordinator rules for running several tasks in parallel on separate Orca workers, one branch each (/design, /logic, /connect-api, or any other command). Defines the standing conditions every worker spec must include (env setup, no dev-server verification, approval gate, atomic commits, no push) so the user does not have to repeat them each run. Use when the user asks to run work in parallel with Orca workers, create N branches and run workers, or orchestrate multi-branch work ("병렬로 진행", "브랜치 N개 만들어 워커로 진행", "오케스트레이션").
---

This skill layers project-independent process rules on top of Orca's built-in `orchestration` skill, which provides the worker mechanics. Its purpose is to make the coordinator include the same standing conditions in every worker's spec automatically. Task-specific rules (components, mobile handling, service branching, etc.) are not defined here: find them in the project rules and existing code, and put them in each worker's spec.

The command each worker runs (`/design`, `/logic`, `/connect-api`, ...) comes from the user's request. Apply the steps below regardless of which command it is; steps that mention screens or Figma apply only when the task involves them.

**The coordinator never changes code.** Implementation, fixes (including fixes after review or a failed check), and commits are done only by workers. The coordinator may read code for the Step 0 survey and verification, and when it finds a problem it sends it back to the owning worker instead of fixing it. Do not push or open PRs unless the user asks. Do not add commit trailers on your own. Do not commit before approval. Do not let two workers edit the same shared file. Report to the user in Korean.

## Step 0 — Before starting

1. **Confirm the base branch with the user.** Default to the project's integration branch (`dev`); use an unmerged prerequisite branch instead only when the tasks depend on it. Run `git fetch` and branch from the latest `origin/<base>`.
2. **Read the project rules first**: `CLAUDE.md`, `.claude/rules/**`, and commit/branch rule documents. Follow the `git-commit` skill's rule-resolution approach for commit format.
3. **Create the issues before spawning any worker (org repos only).** Call the `create-issue` skill once for all tasks, not once per worker, so it can check duplicates across them and against existing issues, and get the user's approval once. Use the returned issue numbers in everything below. Skip this step when `create-issue` reports `org_repo=no`.
4. **Branch names** follow the project's branch rule (convention `feat/<name>`), with the issue number at the end when there is one (e.g. `feat/master-admin-413`). If Orca adds a prefix (e.g. `itsydesign01/`), the worker renames the branch with `git branch -m` immediately on start. Tell each worker its issue number so its commits end with `(#<number>)`.
5. **Survey shared patterns first.** Read how existing code of the same kind on the base branch handles what the tasks have in common, and put the findings in the spec. Examples for UI work:
   - how list → detail navigation works
   - how mobile/responsive handling works (when it switches to cards, where labels and buttons go)
   - whether a per-service/tenant branching pattern exists
   - if the Figma design has mobile breakpoints, use those designs as the reference
   - **Figma links are not the whole design.** For every link the user gives, read the node's description (the description/annotation panel text) and open every other design it references (other node links, screen codes, "see the create board"). Those designs are part of the source of truth. List the referenced nodes in the spec so workers read them too.
6. **Prevent shared-file conflicts.** If several workers would touch the same shared file (constants, routes, types), assign it to **one branch only** and forbid the others from editing it. Decide the merge order so the owning branch's PR merges first.
7. **Unify behavior across tasks.** Specify one behavior for equivalent features in the spec so workers do not diverge. If existing code is not already consistent, ask the user which to follow.
8. **Verify, do not trust.** Never accept a worker's claim about "existing convention" without checking it in the code.

## Step 1 — Standing worker conditions (put these in every spec verbatim)

- Copy local env files such as `.env.local` from the base-branch worktree. If `node_modules` is missing or incomplete, install it using the project's method (`npm ci`, etc.).
- **Do not verify with a dev server** (no dev-server runs, no browser viewport checks). If a server is truly needed, use a distinct port per worker.
- Do not change existing behavior. Nothing may affect other services or screens.
- No guessing values that must come from the source of truth (Figma, API spec, etc.). For anything unconfirmable, send an `ask` to the coordinator and end the turn.
- Keep running notes for the PR instead of guessing: Figma node IDs used, what is deliberately left out (TODO), checks actually run and skipped, pre-existing problems noticed but not fixed, shared files changed and why, and **items needing confirmation** (missing design, backend values, planning decisions). For each confirmation item, record where, what is unclear, how it is handled for now, and who should confirm it.
- Read the Figma nodes listed in the spec (the coordinator already resolved the references from the descriptions in Step 0; do not re-discover them). If a description mentions a design that is not in the spec, or a listed one cannot be opened, send an `ask` instead of skipping it or opening it on your own. Report the nodes actually read in the PR notes.
- State the shared patterns and project rules from Step 0 explicitly in the spec. Do not let workers infer conventions.
- Include the commit conditions from the start: **atomic commits, no trailers, no push** (Step 3).

## Step 2 — Approval gate

1. When implementation and static checks (type check and lint with zero errors) are done, report the result with `ask`, including the worker's PR notes (especially the items needing confirmation), and **wait for user approval**. Keep waiting even if the answer is slow.
2. Before approval, do not run review, cleanup, or commit.

## Step 3 — After approval (worker)

1. Code review → fix Critical findings → `/simplify`.
2. **Atomic commits**: split by logical unit, and each commit must pass type check and lint on its own.
3. Commit message format follows the project rules (the `git-commit` conventions if none). Add trailers only when project rules or the user say so.
4. **No push, no PR.** Only when the user asks.

## Step 4 — PRs (coordinator, only when the user asks)

- Open one PR per branch with the `create-pr` skill, targeting the base branch confirmed in Step 0. Pass each branch's PR notes (worker reports plus anything the user added in chat) to it so they appear in the PR's additional-information block.
- If a branch owns a shared file, **write the prerequisite PR and merge order in the body of every other PR**.
- After opening, give the user the list of PR URLs.

## Report format

Summarize each worker's result per branch: branch / changed files / type check and lint result / unresolved `ask` / next step (e.g. awaiting approval).
