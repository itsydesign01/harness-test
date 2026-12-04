# Issue Conventions

> Used only for items a project does not define. Source: the 이전 하네스 column of the harness repo's `wiki/skills/README.md`.

## When

Create the issue **before touching any code**; an issue is the declaration "I am taking this work". A bug found during work that is out of the current branch's scope gets no issue and no fix in that branch; record it in the PR notes instead.

## Templates

The convention templates in `assets/` are verbatim copies of their source: `feature_request`, `bug_report`, `task`, `documentation`. Each one's front matter gives the title prefix (`[Feature] `, `[Bug] `, `[Refactor] `, `[Docs] `) and the default label. `draft.sh` applies them; a project's own template of the same name always wins.

## Title

The template's title prefix followed by a short description of the work, e.g. `[Feature] 로그인 폼 유효성 검사 추가`. If the project's existing issues follow a more specific pattern, follow the project.

## Linking

The issue number goes at the end of the branch name (`feat/login-validation-12`) and at the end of every commit subject (`(#12)`). Whether the PR closes the issue (`Closes #12`) is decided by the project's PR rules; this skill never closes issues.

## Board

Added to the repo's project board in its entry column. Priority, Size, and similar fields are left to the team unless the project rules say otherwise.
