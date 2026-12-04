# PR Conventions

Used only for items the project does not define. Source: the 이전 하네스 column of the harness repo's `wiki/skills/README.md`.

## Title

Same format as commit subjects: `type: 설명` (using the branch name as-is is also allowed).

## Body skeleton (convention template)

When the project has no PR template, the body skeleton is the convention template in `assets/pr-template.md` (a verbatim copy of the source; the preflight seeds the draft with it, HTML comments removed). Fill each section in Korean.

- Keep the template's headings exactly as written, emoji included.
- Fill the checklist truthfully: tick only what was actually verified, leave the rest unchecked.
- Layered on top, as described in `SKILL.md`: the structured items under "추가 사항 및 정보" and the separate "확인 필요" checklist section.
- **Issue link**: used only when the project's own rules and PR template do not define how issues are linked or closed. For org repos (`org_repo=yes`) when an issue number is known, add a `## 관련 이슈` section with `Closes #<number>` right after "변경 이유" (so the issue closes on merge). Otherwise omit it. If the project says to close issues manually or not to put `Closes` in the body, do not add it.

## Settings

- Base branch: `dev`. `main` takes release PRs only.
- Assignee: the author; reviewers and labels as the project requires
- Size: 200-400 changed lines recommended; over 600 lines, suggest splitting into logical units
- Draft PR: use only when the user asks
