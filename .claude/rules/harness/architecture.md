---
paths:
  - "src/**/*.{ts,tsx}"
  - "src/assets/**"
  - "public/**"
---

# Where code goes

These are shared harness rules. If a rule outside `.claude/rules/harness/` or the project's `CLAUDE.md` conflicts with one here, follow the project's rule.

Layers: `app → layouts → features → entities → shared`. There is no `widgets` layer: compose several features/entities in `layouts` or in the page.

## features vs entities

| | entities | features |
| --- | --- | --- |
| Meaning | noun: "what is this domain?" (User, Post) | verb: "what does the user do?" (login, createPost) |
| API / hooks | GET, `useQuery`/`useSuspenseQuery` | POST/PUT/DELETE, `useMutation` |
| Components | presentational (UserAvatar, PostCard) | action forms (LoginForm, PostCreateForm) |

When unsure, ask: "Is it needed to show the screen if the user does nothing?" If yes, it goes in entities. If no, it goes in features.

Create `entities/<x>/` only if all three hold. Otherwise keep it in the page or feature that uses it.
1. It has domain identifiers (`id`, `status`, `author`, ...).
2. It is likely to be used by several pages or features.
3. It maps 1:1 to a backend REST resource (`/users/:id`). A derived view such as `Bracket` (built from Tournament/Match) is not an entity.

## Decision flow

1. Triggered by a user action (click, submit, input) → features.
2. Represents domain data → entities. If it must import from `features/` → features or the page.
3. Not tied to any domain (Button, Modal, Spinner, useDebounce) → the DS if it exists there, otherwise `shared/ui` or `shared/hooks`. UI used by one page only (e.g. `TournamentPageHeader`) → that page's folder.
4. Page layout or navigation → layouts.

## Breaking up composite UI

- entities: pure lists (props only), lists that call their own entity query hook, simple cards.
- `shared/ui`: pagination. Filter chips and search boxes (UI only, `onChange` prop) also go here when domain-agnostic, and in entities when domain-specific.
- features: create/delete buttons that call a mutation.
- features or the page: a section that combines the parts above. Prefer composing in the page: entities are the ingredients, features are the tools, the page is the cook.

## Sharing across slices

- One feature needs another feature's code: move shared lookups, types and presentation into entities, or compose the actions in app/layouts. Do not depend at runtime on another feature's action hooks, even through its barrel.
- One entity references another: go through the barrel, in one direction only (Post → User, never back), and import only types. If this creates a cycle, move the shared type to `shared`.

## Hooks and slice layout

- Queries (`useQuery`/`useSuspenseQuery`/`useInfiniteQuery`) go in `entities/<도메인>/<도메인>.query.ts`. Mutations go in `features/<도메인>/<도메인>.mutation.ts`.
- A hook for one feature's action flow (form state, filters) goes at the slice root as `use-*.ts`, e.g. `features/auth/use-login-form.ts`.
- A generic hook with no business logic goes in `shared/hooks/use-*.ts`. A domain-dependent hook never goes in shared (`use-current-user` belongs in `entities/user`).
- Keep slices flat, with no segment folders such as `hooks/`: `<도메인>.api.ts`, `.query.ts`/`.mutation.ts`, `.type.ts`, `.constant.ts`, `PascalCase.tsx` components, and `index.ts` as the public API.
- Props types of a slice's components go in that slice's `<도메인>.type.ts`, exported as types from `index.ts`. Not a PascalCase `X.type.ts` (the file-name lint rule wants kebab-case) and not inside the component file (it may only default-export).
- Exception: Server Actions go in an `actions/` folder with `"use server"`, e.g. `features/sidebar/actions/sidebar.action.ts`.
- Names: folders and non-component files kebab-case, constants UPPER_SNAKE_CASE. Inside one slice import with `./`; across slices use `@/` and the barrel.
- A route's `params`/`searchParams` Props type stays in its `page.tsx`/`layout.tsx`. Global declarations (`*.d.ts`) go at the `src/` root.
- Keep array and object literals out of the component body: move constants to module scope. Do not move code to `shared` before a second user needs it.

## Server and client components

- `page.tsx` and `layout.tsx` stay Server Components (they also export `metadata`). Put `"use client"` only on the leaf components that need state, effects, browser APIs or event handlers, and import those from the page.
- Never import a Server Component into a Client Component. Pass it as `children` or another prop.
- The page wraps a component that calls `useSearchParams` in `<Suspense>` (only `next build` reports a missing one).
- Zustand stores are read with a selector: `useAuthStore((s) => s.isAuthenticated)`. Never destructure the whole store (`const { x } = useAuthStore()`): every state change then re-renders the component. For several values, wrap the selector in `useShallow` (`zustand/react/shallow`).

## Routes and pages

- Paths come from `ROUTES` (`@/shared/constants`), never string literals (`router.push("/products")`, `href="/products"`). Add a new path to `ROUTES` first.
- A page reachable without login: add its `ROUTES` entry to `PUBLIC_PATHS` in `src/proxy.ts` (OAuth callbacks also to `CALLBACK_PATHS`), or the proxy redirects it to the login page.
- Every page below the root declares its own `alternates.canonical` in `metadata`; otherwise it inherits the root canonical (home).

## shared, layouts, app

- `shared/`: `ui` (never reimplement a DS component; UI props types go in `shared/types/common.type.ts`), `lib` (library wiring: axios, server-fetch, query-client), `hooks`, `utils` (`*.util.ts`; no own `cn`, use the DS one), `constants` (`api`/`app`/`auth`/`query-keys`/`routes` `.constant.ts`; app identity such as `APP_NAME` lives in `app.constant.ts`), `schemas` (Zod `*.schema.ts`), `stores` (`*.store.ts`), `types`. There is no global `src/stores/` or `src/types/`.
- `shared/config/`: `theme.ts` (brand color overrides only in `customThemeTokens`), `env.ts` (client env, read as `env.<KEY>`, never `process.env`), `server-env.ts` (server-only, kept out of the barrel) and `index.ts`.
- A new env variable: update the `env.ts` schema, `.env.example` and the README env table together. Give it a default so an unset value still builds. Secrets never get the `NEXT_PUBLIC_` prefix; `NEXT_PUBLIC_*` values are read as literal `process.env.NEXT_PUBLIC_X` in `env.ts` (no dynamic keys).
- `layouts/`: reusable app-shell components (Header, Footer, ConditionalLayout). Route protection and redirects go in `proxy` in `src/proxy.ts`, not in a layout.
- Editing `src/proxy.ts`: build redirects from `request.nextUrl.clone()` (`new URL()` drops the basePath), check that a `redirect` query value is an internal path, keep `api` excluded in the matcher, and keep it light (it runs on every request).
- Global providers go in `src/app/providers/Providers.tsx`: app-wide infrastructure outside, UI context inside. `<Toaster />` and `QueryProvider` are already mounted there once; never mount them again. The error-monitoring SDK goes in `src/instrumentation.ts`. Pretendard lives in `src/app/fonts/`. Use `src/assets/fonts/` only for extra fonts.

## assets vs public

- `src/assets/` (default): anything a component imports. SVGs in `icons/` are imported as React components (SVGR). Images go in `images/`.
- `public/`: keep it minimal. Use it only for files reached by URL: favicon.ico, files linked from outside, and paths built at runtime.
