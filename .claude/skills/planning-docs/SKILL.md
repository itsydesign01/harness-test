---
name: planning-docs
description: Look up what the planning documents say about a screen or feature (screen definition with components, copy and states; feature spec; requirements; user flows) through the AX Portal MCP, returning only the sections asked for. Finds the project and the screen from a Figma URL, a legacy screen code (BP00203), a planning ID (SCR-/FUNC-/REQ-/FLW-) or a screen name. Use when the user asks what the planning docs say ("이 화면 기획 뭐야", "화면정의서 문구 확인", "기능명세 찾아줘", "SCR-ADM-PNT-003 봐줘"), or when create-pr or verify-screen needs planning IDs, copy or states.
allowed-tools: mcp__ax-portal__list_projects, mcp__ax-portal__search_documents, mcp__ax-portal__search_portal, mcp__ax-portal__get_document, Read, Grep, Glob
---

The planning documents live in the planners' git repository (planning-kit). AX Portal syncs them and serves them through its MCP with the user's own permissions. The harness keeps no copy. Read only the sections you need: a project's screen definition and feature spec run far past what `get_document` returns (the first 60,000 characters, `truncated: true`), so the part you want is usually cut off. Report to the user in Korean.

This skill only reads. When the planning documents and Figma (the design or its description) disagree, do not pick one: which of them is the source of truth for behavior is not decided. Quote both and report the difference as an item for 기획 to confirm.

If the `mcp__ax-portal__*` tools are not available, stop and tell the user to connect AX Portal (포털의 'AI 연결' 메뉴에서 개인 접근 토큰을 만들고 Claude Code 연결 방법을 따른다). Do not read planning documents from anywhere else (Notion, exported HTML, local copies); they can be stale.

## Step 1 — Project

The same ID names a different screen in another project (`SCR-ADM-PNT-003` is 기프티콘 목록 in `parkgolf-on` and 포인트 조정 in `watereffect`). Settle the project first and keep only its results.

1. With a Figma URL: `search_documents` with its file key (`figma.com/design/<fileKey>/...`). The project whose screen definition contains the key is the project.
2. Otherwise: `list_projects`, and use a project only if exactly one name plainly matches the repository (`WaterEffect` → `watereffect`).
3. Otherwise ask the user once, listing the candidates. Do not guess from folder names.

## Step 2 — Planning ID

| Input | How to resolve |
| --- | --- |
| `SCR-…`, `FUNC-…`, `REQ-…`, `FLW-…` | Use as is. |
| Figma URL | `search_documents` in the project with `node-id=<id>` as written in the URL (`node-id=4001-140214`). The screen list row gives the screen ID. A node inside a frame does not match: ask for the frame's URL or use its legacy code. |
| Legacy screen code (`BP00203`, in Figma frame names and API descriptions) | `search_documents` in the project with the code. Screen details record it as `원 화면ID`; some projects also have `00-domain/legacy-screen-map.md`. |
| Screen or feature name | `search_documents` in the project. Ask when several match. |

## Step 3 — Sections

Call `search_portal` with `types: ["DOCUMENT"]`, `limit: 6`, and a query of ID, name and section name, one section per call:

```
SCR-ADM-PNT-003 기프티콘 목록 문구
SCR-ADM-PNT-003 기프티콘 목록 상태 정의
```

Each evidence `text` is one section headed by its path, such as `[화면 상세 › 2.114 SCR-ADM-PNT-003 — 기프티콘 목록 › 문구]`. Keep only evidence whose `sourceId` starts with `<project>/` and whose path names your ID as the screen or feature itself. Other screens mention it in their entry and exit paths.

| Need | Document | Section |
| --- | --- | --- |
| Figma node, entry and exit, requirement | `04-screens/screen-spec.md` | `기본 정보` |
| Components, copy, states | `04-screens/screen-spec.md` | `화면 구성` · `문구` · `상태 정의` |
| Shared parts (password rule, empty table) | `04-screens/common-spec.md` | the part's name |
| Features of a screen | `05-features/feature-spec.md` | query `기능 상세 관련 화면 <screen ID> 근거 REQ 담당` with `limit: 8`; keep the `FUNC-…` sections and `기능 목록` rows whose `관련 화면` lists the screen |
| Behavior and server rules | `05-features/feature-spec.md` | `기능 상세 › FUNC-…` |
| Acceptance criteria | `02-requirements/requirements.md` | `요구사항 상세 › REQ-…` |
| Navigation | `03-ia/user-flow.md` | `Flow 상세 › FLW-…` |

Use `get_document` only for small documents such as `00-domain/legacy-screen-map.md`. If it comes back `truncated: true`, the rest is missing: never conclude from it that something does not exist. Never call it for the screen definition or the feature spec.

Each document's header table carries `문서 상태` (Draft · Review · Approved) and `버전`. Get them with one `search_documents` query `문서 상태` in the project. A Draft can still change.

## Reading the content

- `[확인필요] (Q16)`: the planners have not decided it (question Q16). Do not fill the gap with invented copy, states or behavior; list it as an open item.
- `[개발작성]`: left for the developers to define.
- `피그마에 정의 없음`: the design does not define it either.
- Copy is the `확정 문구` column of `문구`. Quote it exactly, line breaks and punctuation included.

## Report

For each screen or feature: its ID and name, the sections asked for (quoted, tables kept as tables), the document path, status and version, then the open items (`[확인필요]` entries, inputs you could not resolve, differences from Figma).
