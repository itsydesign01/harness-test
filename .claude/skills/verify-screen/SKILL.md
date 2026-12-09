---
name: verify-screen
description: Verify an implemented page in a real browser with Playwright MCP — render per viewport, compare with the Figma design, and optionally check behavior and API calls. Runs only when the user invokes /verify-screen.
disable-model-invocation: true
argument-hint: "[route] [figma-url]"
allowed-tools: mcp__playwright__browser_navigate, mcp__playwright__browser_resize, mcp__playwright__browser_snapshot, mcp__playwright__browser_take_screenshot, mcp__playwright__browser_console_messages, mcp__playwright__browser_network_requests, mcp__playwright__browser_evaluate, mcp__playwright__browser_click, mcp__playwright__browser_type, mcp__playwright__browser_close, Bash(pnpm dev), Bash(rm -rf .playwright-mcp), Bash(node *report.mjs:*), mcp__ax-portal__list_projects, mcp__ax-portal__search_documents, mcp__ax-portal__search_portal, mcp__ax-portal__get_document, Read, Grep, Glob
---

`build-screen` checks the layout of a screen it builds. This fuller check (design comparison, copy, states, behavior, API) is slow and costly, so it runs only when the user asks with `/verify-screen`. Code checks (lint, types, tests) belong to the hooks and CI, not here. Report to the user in Korean.

Arguments: $ARGUMENTS

Whenever the user has to decide something (a route, whether to start the dev server, a fix that needs a decision), ask with the AskUserQuestion tool, never as lettered choices in text. Each call takes 1–4 questions with 2–4 choices each: put your recommendation first and add "(추천)" to its label. Show what the decision needs as text before the call.

## 1. Prepare

1. Route: take it from the arguments. If none is given, ask the user. Never derive it from a screen ID or folder name; developers decide routes.
2. Figma: the design node URL from the arguments or the conversation. Without one, skip the design comparison in step 2 and say so in the report.
3. Dev server: check whether it already answers (`browser_navigate` to `http://localhost:3000<route>`, or the port the user named). If not, ask the user before starting `pnpm dev`. If you start it, stop it when done.
4. Screen definition: get the screen's `문구` and `상태 정의` as `.claude/skills/build-screen/references/planning-docs.md` says, from the Figma URL or the screen ID. If that file is missing, the project has no planning documents in AX Portal, or AX Portal is not connected, skip the copy and state checks below and say so in the report.

## 2. Viewports

Read the breakpoints from the `Breakpoints` line of `.claude/rules/**/design-system.md`. Check 1920, each breakpoint above 0 and the pixel below it, and 360. Skip widths below `sm` when the screen definition marks the page "모바일 X".

For each viewport (`browser_resize`, then `browser_snapshot`):

- The page renders without console errors (`browser_console_messages`).
- Every main element from the design is present; nothing overlaps, overflows or is clipped.
- Where a size matters, measure it with `browser_evaluate` instead of judging from a screenshot.
- With a Figma node: take the Figma screenshot (Figma MCP `get_screenshot`) and a page screenshot at the same width, compare them, and list the differences with the exact values from the design.

With the screen definition, check the copy once, at 1920: every `확정 문구` the default state shows appears exactly as written. Compare the text from `browser_snapshot`, not a screenshot.

## 3. Behavior (only when the user asks, or the arguments mention logic or API)

- Logic: conditional show/hide, required-field validation, state changes, navigation.
- API: requests go out as expected (`browser_network_requests`), data loads and displays, error responses are handled.
- States: with the screen definition, each state in its `상태 정의` that you can reach (Empty, validation errors, dialogs) shows as defined, with its copy. List the states you could not reach.

## 4. Fix loop

Fix what fails, then recheck from step 2 for the affected viewports. Stop and ask when a fix needs a decision (a design that conflicts with the design system, a missing message, an unclear route, a screen definition that differs from Figma, a `[확인필요]` item in the screen definition).

## 5. Clean up and report

1. `browser_close`. Delete every screenshot you saved, and delete the `.playwright-mcp/` folder if it exists (Playwright MCP logs, snapshots and screenshots).
2. Stop `pnpm dev` if you started it.
3. Report one line per viewport (pass / what differed and what you changed), then the open items. Record each open item that evidence shows is a design system or harness problem with the `report-problem` script (`--by agent --skill verify-screen`), as `.claude/skills/report-problem/SKILL.md` says, and say which ones you recorded. The user decides when the screen is done.
