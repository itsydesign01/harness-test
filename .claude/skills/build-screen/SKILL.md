---
name: build-screen
description: Build a screen from its Figma design with @itandsy/design-system components - first the UI (layout, styling, responsive), then the behavior the Figma description specifies ([동작], [필수 입력], [수정 시 다른 점] - validation, conditional display, navigation, edit mode), leaving API calls as TODOs for connect-api. Takes copy and states from the screen definition in AX Portal and asks instead of guessing. Also answers two lookups on their own - how to use a design system component (import, props, defaults) or which one a Figma component is, and what the planning documents say about a screen or feature. Use when the user asks to build a screen or only its UI from Figma, or to implement the behavior in a Figma description ("이 피그마 화면 만들어줘", "디자인 보고 UI만 만들어줘", "디스크립션 동작 구현해줘"), asks about a design system component ("이 컴포넌트 props 뭐야", "디자인 시스템에 이거 있어?", "피그마 컴포넌트 코드로 뭐야"), or asks what the planning docs say ("이 화면 기획 뭐야", "화면정의서 문구 확인", "SCR-ADM-PNT-003 봐줘").
argument-hint: "[figma-url...] [UI만]"
allowed-tools: Bash(bash *ds-usage.sh:*), mcp__ax-portal__list_projects, mcp__ax-portal__search_documents, mcp__ax-portal__search_portal, mcp__ax-portal__get_document, Read, Edit, Write, Grep, Glob
---

Build a screen from its Figma design: the UI first, then the behavior its Figma description specifies. API comes later (the `connect-api` skill), and checking the page in a browser is `/verify-screen`. Write the code by the project's rules (`.claude/rules/**/*.md`, loaded when you edit matching files; a project's own rules win). This skill does not repeat them. Report to the user in Korean.

Arguments: $ARGUMENTS

## Scope

- UI and behavior by default. When the user asks for the UI only ("UI만"), stop after Step 3 and skip everything about the description.
- Behavior only (the UI is already built, or the user gives only the description): work on the existing screen code. Skip Step 1 items 1–3 and Step 3.
- Behavior needs the Figma description: the planners' note with `[동작]`, `[필수 입력]` and `[수정 시 다른 점]`. If it is neither among the URLs nor on the design nodes, ask once for its URL. Without it, build the UI only and say so.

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

1. Read **every** Figma URL given with Figma MCP `get_design_context`. Skip none.
2. Text that comes back broken (`���`): request that node again or look at its screenshot (`get_screenshot`). Never type text you could not read.
3. For each viewport the design has, note the values that differ between viewports (font size, padding, gap, height) and the ones that stay the same. Breakpoints and the `webResponsive-*` tokens are in `.claude/rules/**/design-system.md`: the tokens switch by themselves and take no breakpoint prefix, so only the other differing values need `sm:`/`md:`/`lg:`.
4. Get the screen's `화면 구성`, `문구` and `상태 정의` with [references/planning-docs.md](references/planning-docs.md), from the Figma URL. When the project has no planning documents in AX Portal or AX Portal is not connected, skip this and say so in the report.
5. Read the Figma description and list every `[동작]`, `[필수 입력]` and `[수정 시 다른 점]` item as a checklist.
6. Where the screen goes (route, page or slice) comes from the user or the existing code. Never derive a route from a screen ID; ask.

## Step 2 — Map components, then ask

1. Look up each Figma component with [references/ds-usage.md](references/ds-usage.md) (Figma component names work as input) and use the design system component with the props the design shows.
2. Before building one the design system lacks, check `shared/ui` for the project's own component (empty state, field error text, dialog).
3. Show the user, in Korean:
   - design system components to use, and components to build with the reason the design system has none;
   - the behavior checklist from Step 1;
   - questions: values Figma does not show, behavior items that are unclear, `[확인필요]` items in the screen definition, and every difference between Figma and the screen definition (quote both; do not pick one).

   With questions, build after the user answers them. With none, go on.

## Step 3 — Build the UI

1. Put all viewports in one component, mobile first: the xs value bare, and a `sm:`/`md:`/`lg:` prefix only where the value changes. Use a custom breakpoint only where the standard ones cannot express the design.
2. Layout, placement, styling, responsive. Event handlers stay empty in this step (`console.log` only), and there are no API calls.
3. Build the states the design or the screen definition shows (empty, error). An empty state uses the project's empty-state component.
4. Field error slots: when the design system input shows its own error message (check its props in the lookup), add no element for it. Only where it shows none, place the project's field error component. Never both on one field.
5. Copy exactly as Figma and the screen definition give it, as settled in Step 2: characters, line breaks and punctuation.
6. Images: download Figma image assets with `curl` into `src/assets/images/<domain>/`, and resize any file over 1MB.
7. Icons Figma gives no SVG for: export a PNG with Figma MCP into `src/assets/images/<domain>/icons/` and add `// TODO: SVG로 교체 필요`. Switch to an SVG import when the user provides the file.
8. No `dark:` classes, even when the Figma code has them: the semantic tokens follow the theme.

## Step 4 — Behavior

Skip this step for the UI only.

1. Types for the screen's fields, named after the Figma fields, in the slice's type file. Query and mutation hooks the screen needs, with an empty `queryFn`/`mutationFn` and a TODO naming the operation when known (`// TODO: POST /auth/login (connect-api)`).
2. Implement every checklist item:
   - Required fields and validation with the form pattern the project's existing forms use (the boilerplate uses React Hook Form with a Zod schema in `shared/schemas`). Messages come from the description or the Figma text only.
   - Field errors: pass the message to the design system input's own error prop when it has one; otherwise render it in the project's field error component and link it with `aria-describedby`. Never both.
   - Conditional show/hide, enable/disable and fixed values.
   - Adding and removing items, with the limits the description gives (such as a maximum count).
   - Navigation (`router.push`).
   - Edit mode: every `[수정 시 다른 점]` item.
3. Where data comes from or goes to the server, leave an empty function with a TODO naming the operation. Do not connect APIs: `connect-api` replaces these TODOs.
4. Implement no behavior the description does not specify.

The harness hooks run ESLint, Prettier, the type check and tests on every edit. Fix what they report; there is no separate check step.

## Step 5 — Report

In Korean: files created or changed, design system components used, components built, images downloaded and icons left as PNG with a TODO. With behavior: the checklist with each item done or not, and the API TODOs left. Then the open items: unanswered questions, differences from the screen definition, `[확인필요]` items, and gaps in the design system docs found in the lookup.

End with the next steps:

- UI만 만들었으면 동작 구현: `/build-screen [Figma 디스크립션 URL]`
- API 연결: `/connect-api` (남긴 API TODO)
- 화면 검증: `/verify-screen [route] [figma-url]` (동작까지 보려면 인자에 "동작 확인")

Do not connect APIs here, and do not check the page in a browser: `/verify-screen` does that when the user asks.
