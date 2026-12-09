---
name: build-screen
description: Build a screen from its Figma design with @itandsy/design-system components - first the UI (layout, styling, responsive), checked in a browser at every breakpoint, then the behavior the Figma description specifies ([동작], [필수 입력], [수정 시 다른 점] - validation, conditional display, navigation, edit mode), leaving API calls as TODOs for connect-api. Takes copy and states from the screen definition in AX Portal and asks instead of guessing. Also answers two lookups on their own - how to use a design system component (import, props, defaults) or which one a Figma component is, and what the planning documents say about a screen or feature. Use when the user asks to build a screen or only its UI from Figma, or to implement the behavior in a Figma description ("이 피그마 화면 만들어줘", "디자인 보고 UI만 만들어줘", "디스크립션 동작 구현해줘"), asks about a design system component ("이 컴포넌트 props 뭐야", "디자인 시스템에 이거 있어?", "피그마 컴포넌트 코드로 뭐야"), or asks what the planning docs say ("이 화면 기획 뭐야", "화면정의서 문구 확인", "SCR-ADM-PNT-003 봐줘").
argument-hint: "[figma-url...] [UI만]"
allowed-tools: Bash(bash *ds-usage.sh:*), Bash(node *report.mjs:*), Bash(pnpm dev), Bash(rm -rf .playwright-mcp), mcp__playwright__browser_navigate, mcp__playwright__browser_resize, mcp__playwright__browser_take_screenshot, mcp__playwright__browser_console_messages, mcp__playwright__browser_evaluate, mcp__playwright__browser_click, mcp__playwright__browser_close, mcp__ax-portal__list_projects, mcp__ax-portal__search_documents, mcp__ax-portal__search_portal, mcp__ax-portal__get_document, Read, Edit, Write, Grep, Glob
---

Build a screen from its Figma design: the UI first, checked in a browser, then the behavior its Figma description specifies. API comes later (the `connect-api` skill), and checking copy, states, behavior and API in a browser is `/verify-screen`. Write the code by the project's rules (`.claude/rules/**/*.md`, loaded when you edit matching files; a project's own rules win). This skill does not repeat them. Report to the user in Korean.

Arguments: $ARGUMENTS

## Asking and progress

- Whenever the user has to decide something (a choice, a value, a route, whether to start the dev server), ask with the AskUserQuestion tool, never as lettered choices in text. Each call takes 1–4 questions with 2–4 choices each: put your recommendation first and add "(추천)" to its label. A value that fits no choice comes back through "Other". Show what the decision needs (lists, checklists, quotes) as text before the call.
- When building (not for a lookup alone), add the steps this run takes to the task list at the start (TaskCreate; TodoWrite in older Claude Code): Step 1 to Step 6, minus the steps the scope skips. Mark a step in progress when you start it and completed when it is done, so the user can see where the work is.

## Scope

- UI and behavior by default. When the user asks for the UI only ("UI만"), stop after Step 4 and skip everything about the description.
- Behavior only (the UI is already built, or the user gives only the description): work on the existing screen code. Skip Step 1 items 1–4, Step 3 and Step 4.
- Behavior needs the Figma description: the planners' note with `[동작]`, `[필수 입력]` and `[수정 시 다른 점]`. If it is neither among the URLs nor on the design nodes, ask once for its URL. Without it, build the UI only and say so.

## Units in parallel

A unit is the screens that share code: one menu's list, create and detail screens with their slice, types and hooks. Different units share only the shared files (routes, menu, layouts, `shared/`). With one unit, do every step yourself. With two or more, give each unit to a subagent (Agent tool) and run them in parallel:

1. Step 1 (you): items 1 and 7, then split the frames into units. Launch the subagents in one message, at most four at a time (each edit runs the type check hook, and more slow the machine down); start the next as one finishes. Each subagent does Step 1 items 2–6 and Step 2 items 1–2 for its unit and returns: the frames taken and left out, the component mapping and the components to build, the behavior checklist, its questions with choices and a recommendation, the assets to download, and the changes it needs in shared files.
2. Step 2 (you): show the units' results together, then ask every question.
3. Step 3 (you, then the subagents): make the shared changes first. Then continue each unit's subagent with SendMessage (it keeps what it read; without SendMessage, start a new one with the unit's result) to do Step 3 and, unless UI only, Step 5 for its unit, with the answers that concern it.
4. Step 4 and Step 6 (you): check every screen with one dev server, fix, and report per unit.

Each subagent prompt names the unit's frames, folders and route, and says: read `.claude/skills/build-screen/SKILL.md` and do the steps named; write only in the unit's folders and report changes needed elsewhere; the type check hook checks the whole project, so fix errors in your own files and leave the others to their units; start no dev server or browser and run no git command; ask the user nothing and return every question and open item instead.

## Lookups

Two lookups serve the steps below and also answer questions on their own. For a question alone ("이 컴포넌트 props 뭐야", "이 화면 기획 뭐야"), read the matching reference, answer, and stop; do not start building.

| Need | Read |
| --- | --- |
| How to use a design system component, or which one a Figma component is | [references/ds-usage.md](references/ds-usage.md) |
| What the planning documents say about a screen or feature | [references/planning-docs.md](references/planning-docs.md) |

## Sources

- Figma is the latest. Layout, values and copy come from the design; behavior comes only from the Figma description.
- The screen definition gives the screen's components, copy and states. When it disagrees with Figma, do not pick one; ask in Step 2.
- The feature spec is an early planning document that the Figma description has replaced. Do not read it for behavior or add behavior from it.
- Never guess. Every value, behavior and message comes from these sources; when none of them shows it, ask the user. This holds in every step.

## Step 1 — Read

1. Frames: take the frames the URLs point to. When the user names screens or a menu section instead ("로그인, 메인, 직원 관리"), or a URL points to a whole page or section, list every frame in that range with Figma MCP `get_metadata`: list, detail and edit screens, dialogs and state frames included. Keep the frames taken and the frames left out, each with its reason, for Step 2. With two or more units, go on as "Units in parallel" says.
2. Read **every** frame taken with Figma MCP `get_design_context`. Skip none.
3. Text that comes back broken (`���`): request that node again or look at its screenshot (`get_screenshot`). Never type text you could not read.
4. For each viewport the design has, note the values that differ between viewports (font size, padding, gap, height) and the ones that stay the same. Breakpoints and the `webResponsive-*` tokens are in `.claude/rules/**/design-system.md`: the tokens switch by themselves and take no breakpoint prefix, so only the other differing values need `sm:`/`md:`/`lg:`.
5. Get the screen's `화면 구성`, `문구` and `상태 정의` with [references/planning-docs.md](references/planning-docs.md), from the Figma URL. When the project has no planning documents in AX Portal or AX Portal is not connected, skip this and say so in the report.
6. Read the Figma description and list every `[동작]`, `[필수 입력]` and `[수정 시 다른 점]` item as a checklist.
7. Where the screen goes (route, page or slice) comes from the user or the existing code. Never derive a route from a screen ID; ask.

## Step 2 — Map components, then ask

1. Map what the design places. The design context shows the component instances in each frame: look each one up with [references/ds-usage.md](references/ds-usage.md) (Figma component names work as input) and use it with the props the design shows. Where the design builds a part from smaller components (fields, buttons, dividers, text), use those same components. Do not swap in a larger design system component, such as a whole form or page template, because its name or look matches: it brings its own copy, layout and states that the design does not use. Composing the components the design places is not building a component the design system has.
2. Check `shared/ui` for the project's own components (empty state, field error text, dialog): use its wrapper instead of the bare design system component it wraps, and use its component before building one the design system lacks.
3. Show the user, in Korean, as text:
   - the frames taken and the frames left out, each with its reason;
   - design system components to use, and components to build with the reason the design system has none;
   - the behavior checklist from Step 1.

   Then ask with AskUserQuestion: values Figma does not show, behavior items that are unclear, `[확인필요]` items in the screen definition, and every difference between Figma and the screen definition (quote both in the question; do not pick one). With more than four questions, ask in rounds, and put a question whose choices depend on another answer in a later round.

   With questions, build after the user answers them. When an answer does not clearly pick one choice or give the value (an "Other" text that fits more than one choice), ask again about that item alone. Never settle it yourself, not even toward your recommendation. With no questions, go on.

## Step 3 — Build the UI

1. Put all viewports in one component, mobile first: the xs value bare, and a `sm:`/`md:`/`lg:` prefix only where the value changes. Use a custom breakpoint only where the standard ones cannot express the design.
2. When the design has one width only, the other widths follow the design system components' own responsive behavior, and what you write around them (page shell, grids, fixed widths) must still fit every width. A side menu needs a small-screen form: use the one the design system's menu component documents (lookup). Step 4 checks this.
3. Layout, placement, styling, responsive. Event handlers stay empty in this step (`console.log` only), and there are no API calls.
4. Build the states the design or the screen definition shows (empty, error). An empty state uses the project's empty-state component. Where the screen waits for data and the design shows no loading state, use the design system `Skeleton` shaped like the content.
5. Field error slots: by the "Field errors" table in `.claude/rules/**/design-system.md`. An input that shows its own message (`negative`) gets no extra element; only the others get the project's field error component. Never both on one field.
6. Copy exactly as Figma and the screen definition give it, as settled in Step 2: characters, line breaks and punctuation.
7. Images: download Figma image assets with `curl` into `src/assets/images/<domain>/`, and resize any file over 1MB.
8. Icons Figma gives no SVG for: export a PNG with Figma MCP into `src/assets/images/<domain>/icons/` and add `// TODO: SVG로 교체 필요`. Switch to an SVG import when the user provides the file.
## Step 4 — Check the screen

Skip this step for behavior only. It checks the layout only; copy, states, behavior and API are for `/verify-screen`, when the user asks.

1. Dev server: check whether the page answers (`browser_navigate` to `http://localhost:3000<route>`, or the port the user named). If not, ask the user before starting `pnpm dev`. When the route sends you elsewhere (such as a login page), ask the user how to open it; do not change the code to get past it.
2. Widths: read the breakpoints from the `Breakpoints` line of `.claude/rules/**/design-system.md`. Check 1920, each breakpoint above 0 and the pixel below it, and 360. Skip widths below `sm` when the screen definition marks the page "모바일 X".
3. At each width, on every screen built (open dialogs with `browser_click`):
   - no console errors (`browser_console_messages`);
   - no horizontal overflow: `document.documentElement.scrollWidth - window.innerWidth` is 0 (`browser_evaluate`), apart from scrolling the design draws (such as inside a table);
   - nothing overlaps, is clipped, or wraps one character per line (`browser_take_screenshot`).
4. At each width the design has: compare a page screenshot with the Figma screenshot (`get_screenshot`) at the same width, and fix the differences with the values from the design context.
5. Fix what fails, then recheck the affected widths. Content that overlaps beside a side menu is usually a viewport prefix where the "Responsive layout" section of `.claude/rules/**/design-system.md` wants a container query: fix that before calling it a design system issue. Stop and ask when a fix needs a decision (a design that conflicts with the design system, a width neither the design nor the design system covers).
6. `browser_close`. Delete every screenshot you saved, and the `.playwright-mcp/` folder if it exists. Stop `pnpm dev` if you started it.

## Step 5 — Behavior

Skip this step for the UI only.

1. Types for the screen's fields, named after the Figma fields, in the slice's type file. Query and mutation hooks the screen needs, with an empty `queryFn`/`mutationFn` and a TODO naming the operation when known (`// TODO: POST /auth/login (connect-api)`).
2. Implement every checklist item:
   - Required fields and validation with the form pattern the project's existing forms use (the boilerplate uses React Hook Form with a Zod schema in `shared/schemas`). Messages come from the description or the Figma text only.
   - Field errors: by the "Field errors" table in `.claude/rules/**/design-system.md` (`negative` with an `id`, or `FieldErrorText` linked with `ariaDescribedBy`). Never both on one field.
   - Conditional show/hide, enable/disable and fixed values.
   - Adding and removing items, with the limits the description gives (such as a maximum count).
   - Navigation (`router.push`).
   - Edit mode: every `[수정 시 다른 점]` item.
3. Where data comes from or goes to the server, leave an empty function with a TODO naming the operation. Do not connect APIs: `connect-api` replaces these TODOs.
4. Implement no behavior the description does not specify.

The harness hooks run ESLint, Prettier, the type check and tests on every edit. Fix what they report; there is no separate code check step.

## Step 6 — Report

In Korean: files created or changed, design system components used, components built, images downloaded and icons left as PNG with a TODO, and the screen check: one line per width (pass, or what differed and what you changed). With behavior: the checklist with each item done or not, and the API TODOs left. Then the open items: unanswered questions, differences from the screen definition, `[확인필요]` items, and gaps in the design system docs found in the lookup. Record each open item that evidence shows is a design system or harness problem with the `report-problem` script (`--by agent --skill build-screen`), as `.claude/skills/report-problem/SKILL.md` says, and say which ones you recorded.

End with the next steps:

- UI만 만들었으면 동작 구현: `/build-screen [Figma 디스크립션 URL]`
- API 연결: `/connect-api` (남긴 API TODO)
- 문구·상태·동작 검증: `/verify-screen [route] [figma-url]` (동작까지 보려면 인자에 "동작 확인")

Do not connect APIs here.
