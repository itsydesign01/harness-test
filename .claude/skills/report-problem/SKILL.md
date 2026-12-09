---
name: report-problem
description: Record a problem that the harness (rules, hooks, skills, scripts) or the design system caused, so it appears in the "보고된 문제" table of the Claude Code metrics dashboard. Use when the user says a problem is the harness's or the design system's ("하네스 문제로 기록해줘", "DS 문제로 남겨줘", "이거 하네스 탓이야", "디자인 시스템 버그 보고해줘"). Other skills run its script at their report step.
argument-hint: "[무엇이 문제인지]"
allowed-tools: Bash(node *report.mjs:*), Read, Grep, Glob
---

Record one problem per run of the script:

```bash
node .claude/skills/report-problem/scripts/report.mjs --by <agent|user> --target <ds|harness> --skill <skill|none> --kind <kind> --summary "<one line>" --evidence "<proof>"
```

- `--by`: `user` when the user says it is a problem (this skill); `agent` when you judge it yourself (another skill's report step).
- `--target`: `ds` for @itandsy/design-system (a component, prop, token or its docs); `harness` for the harness rules, hooks, skills and scripts.
- `--skill`: the skill that was running (`build-screen`), or `none`.
- `--kind`: for `ds`, `missing-component`, `missing-prop`, `doc-gap` or `bug`; for `harness`, `rule-gap`, `rule-conflict`, `hook-false-positive`, `script-error` or `skill-step`. Use another short kebab-case word only when none fits.
- `--summary`: one line in Korean naming what failed and where (the component, rule file, hook or script). The dashboard is shared: no code, no personal data, no prompt text.
- `--evidence`: the error message, `file:line` or rule that shows it.

When the user reports a problem, take what they said as the summary. Ask with AskUserQuestion only for what you cannot tell from it (whether it is the design system's or the harness's), then run the script.

When you report on your own (`--by agent`), report only what evidence shows is the design system's or the harness's: a component or prop the docs promise that does not work, a rule that contradicts another rule or the project's code, a hook that blocks correct code, a harness script that fails. A mistake in your own code is not one, even when a hook caught it. When unsure, do not report it; leave it as an open item.

With telemetry off the script says so and sends nothing; carry on. Tell the user in Korean what you recorded, or that nothing was sent.
