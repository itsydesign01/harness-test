---
name: connect-api
description: Connect frontend code to backend APIs from the project's Scalar API spec. Finds the operations, generates request/response types 1:1 from the spec, writes the API functions, endpoints, query keys and query/mutation hooks by the project's data rules, and wires them into the API TODO call sites. Use when the user asks to connect or hook up an API, replace API TODOs, or implement API calls for a feature, endpoint or screen code like BP00203 ("API 연결해줘", "이 화면 API 붙여줘", "TODO API 연결", "기프티콘 등록 API 연결").
allowed-tools: Bash(bash *api-spec.sh:*), Bash(pnpm type-check), Bash(pnpm exec eslint:*), Read, Edit, Write, Grep, Glob
---

The API spec is the source of truth. `${CLAUDE_SKILL_DIR}/scripts/api-spec.sh` reads it from the Scalar docs page and prints only what you ask for. Never fetch the docs page yourself or read the script's cache; the spec is hundreds of thousands of characters.

Write the code by the project's data rules (`.claude/rules/**/data-fetching.md`, loaded when you edit API, type, query and key files; a project's own rules win). This skill does not repeat them. Report to the user in Korean.

## Docs URL

The script finds it by itself: the project's backend API base URL (`*API_BASE_URL` in `.env.local`, `.env.development.local`, `.env.development` or `.env`) plus `/docs`, and prints which one it used on the first line. Run it from inside the project. If it says no URL was found, or the docs page does not load, ask the user once for the docs URL and pass it with `--url <docs-url>`. Do not guess it.

## Step 1 — Scope

1. Collect the targets: the operations, features or screen codes the user named, plus the API `TODO` comments in the code they point at (`Grep` for `TODO`).
2. Match each target to an operation:

   ```bash
   bash "${CLAUDE_SKILL_DIR}/scripts/api-spec.sh" search 기프티콘 등록
   bash "${CLAUDE_SKILL_DIR}/scripts/api-spec.sh" show POST /watereffect/gifticons
   ```

   `show` gives the parameters, body, auth, description and every response status. Read the description: it often carries rules (permissions, 409 on duplicates).
3. One backend can serve several services, each under its own path prefix and tag (`/watereffect/...`, `/parkgolf/...`), and the same screen code can appear in more than one of them (`[BP00101]` is in both). If the user did not name the service and the matches span more than one, ask which service right away, listing the candidates. Do not infer it from folder names. Never mix operations from two services in one screen.
4. Also ask when a target matches no operation, or several within one service equally well. Otherwise go on without asking.

## Step 2 — Types: generate, do not write

```bash
bash "${CLAUDE_SKILL_DIR}/scripts/api-spec.sh" types POST /watereffect/gifticons --name CreateGifticon
```

It prints `<Base>PathParams`, `<Base>Params` (query), `<Base>Request` (body) and `<Base>Response` as valid TypeScript, copied from the spec: an object shape as an `interface`, anything else (union, array, map, nullable) as a `type`. Choose `--name` by the naming rule (`GetPosts`, `CreatePost`, ...).

- Put the output in the slice's type file. Do not rename fields, change `?`, or change enum values. You may move a repeated nested object into a named entity `interface` (`Gifticon`) as long as its shape stays the same.
- `Response` is already the `data` of the `{ success, data }` envelope, so it is the `T` in `ApiResponse<T>`.
- `not wrapped in an envelope` on a JSON response: do not assume `ApiResponse<T>`. Tell the user which operation it is and what it returns.
- `Blob` response (file download): request it with `responseType: "blob"`. `Blob` body field (upload): send `FormData`.
- `No response type`: the function returns `Promise<void>`.

## Step 3 — Code and wiring

1. Add the endpoint, API function, query key and hook by the data rules. Use the spec's path and method exactly.
2. Replace each matched `TODO` with the hook or function, and remove the TODO.
3. Handle only the error statuses listed in the spec's responses. Use messages from the design or the spec; never invent one. If a message is missing, leave that branch out and report it.
   - 422 with field errors on a form: put each on its field with React Hook Form `setError`, so it shows in the field's error slot, not a toast.
   - Other errors: the DS `toast({ label })` in `onError`.
4. Screen states for the wired data: loading with the DS `Skeleton` shaped like the content, an empty list with the project's empty-state component (`EmptyState`). Keep states the screen already builds.
5. For each endpoint the code now calls, add its default handler to `src/mocks/handlers.ts` (tests fail on a request with no handler).

## Step 4 — Verify

Run `pnpm type-check` and `pnpm exec eslint <changed files>`, and fix what fails. If the backend may have changed during the work, regenerate the types with `--refresh` and compare.

## Step 5 — Report

A table of operation → API function → hook → where it is wired, then the open items: unmatched targets, responses not in an envelope, missing error messages.

## Script reference

- `search <keyword...>`: screen codes, Korean feature names, path fragments or tags; every keyword must match. `tags` lists the groups.
- `show [METHOD] <path>`: the path can be a full request URL or have real IDs (`/users/42` finds `/users/{id}`). Types print TypeScript-style with every reference to a shared schema filled in; `?` is optional, `string(uuid)` is a string format, `// ...` holds the description and constraints. `(same schema as 400)` repeats an earlier body. `--json` gives the raw schema.
- `types METHOD <path> [--name <Base>]`: see Step 2. Without `--name` it uses the operationId.
- `info`: how authentication works. `--refresh`: ignore the 10-minute cache.
- Ignore the spec's `servers` (it can point to localhost); the base URL comes from the project's config.
