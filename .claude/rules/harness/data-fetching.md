---
paths:
  - "src/**/*.{api,type,query,mutation,store,action}.ts"
  - "src/shared/constants/query-keys.constant.ts"
  - "src/app/**/{page,layout}.tsx"
  - "src/app/**/route.ts"
  - "src/proxy.ts"
---

# Data code: API, queries, keys, stores

These are shared harness rules. If a rule outside `.claude/rules/harness/` or the project's `CLAUDE.md` conflicts with one here, follow the project's rule.

## API functions

- Put GET functions in `entities/<도메인>/<도메인>.api.ts` and POST/PUT/DELETE functions in `features/<도메인>/<도메인>.api.ts`. Keep them out of hook files, so queryFn and mutationFn can reuse them and tests stay simple.
- Always use `axiosInstance` from `@/shared/lib/axios`. Never call `fetch` or create a new `axios.create` in a slice, because that bypasses the auth interceptors.
- Take endpoints from `API_ENDPOINTS` (`shared/constants/api.constant.ts`) instead of hardcoding them. Wrap dynamic path segments in `encodeURIComponent`, because axios does not encode them.
- Type the response as `ApiResponse<T>` (`@/shared/types/common.type`) and return `data.data`.
- Handle only domain errors. The interceptor already handles 401 refresh and redirects.
- Name functions `동작 + 엔티티 + 조건`:

| Use | Pattern | Example |
| --- | --- | --- |
| List | `get` + plural | `getPosts` |
| Single | `get` + entity + `By` + condition | `getPostById`, `getUserByEmail` |
| Current user/session | `get` + `Current` + entity | `getCurrentSession` |
| Create / update / create-or-update | `create` / `update` / `save` | `createPost`, `updatePost`, `saveTermsAgreement` |
| Delete / special delete | `delete` / `withdraw` | `deletePost`, `withdrawUser` |
| Other | `send` / `verify` | `sendChatMessage`, `verifyEmail` |

- Types: name models after the entity (`User`, `UserProfile`, `Post`). Name payloads like `GetPostsRequest`, `GetPostsResponse`, `CreatePostRequest`, `UpdatePostRequest`.

## Query and mutation hooks

- Start every `.query.ts` and `.mutation.ts` file with `"use client"`. Keep all hooks for a domain in that one file.
- Name hooks `use + 엔티티 + 조건 + Query/Mutation`. Queries: list `usePostsQuery`, single `usePostQuery`, current `useMeQuery`. Mutations: `use + Create|Update|Delete|Save|Send + 엔티티 + Mutation`, e.g. `useSendChatMessageMutation`, `useLoginMutation`.
- The provider already exists (`QueryProvider` in `shared/lib/query-client.tsx`), so don't add another. In hooks and components, get the client with `useQueryClient()`: tests inject their own client through the provider. `getQueryClient()` is only for the provider itself, and never `new QueryClient()` in app code. Defaults are `staleTime` 5 min, `retry: false`, `refetchOnWindowFocus: false`.
- A query that takes a parameter gets `enabled: !!param`, so it does not run with `undefined`.
- After a mutation succeeds, invalidate the related queries. In `onError`, give the user feedback with the DS `toast({ label })`.

## Query keys

- Define every key in `QUERY_KEYS` in `shared/constants/query-keys.constant.ts`. Never write keys inline. Use the same key for the same data.
- Shape: an UPPER_SNAKE_CASE domain namespace, with `all` as the base and factory functions that spread it. For example: `USERS: { all: ["users"] as const, detail: (userId: string) => [...QUERY_KEYS.USERS.all, "detail", userId] as const }`.
- Key segments are nouns, not verbs (`["getPostsData"]` is wrong), and not kebab-case (`["post-list"]` is wrong).

## Server vs client

| Data | Method |
| --- | --- |
| Shown as-is on first render | `serverFetch` in a Server Component |
| Interactive (refetch, infinite scroll, polling) | query hook |
| Create / update / delete | mutation hook + cache invalidation |

- In RSC and Route Handlers, never call entities/features API functions or query hooks. `axiosInstance` is browser-only, so the call fails with a 500 or 401.
- Import `serverFetch<T>(path, options)` directly from `@/shared/lib/server-fetch`. It is server-only and left out of the `@/shared/lib` barrel. It sets the base URL, attaches the token from `await cookies()`, and unwraps `ApiResponse`. Pass `body` as an object (it serializes it; do not `JSON.stringify`), `withAuth: false` for public APIs, and `T = void` for an empty 2xx.
- When `generateMetadata` and the page need the same data, wrap the fetch in React `cache()` so it runs once. Fetch independent data with `Promise.all`.
- `serverFetch` does not refresh on 401. Catch `ServerFetchError` only when you need to branch on `statusCode` (401 → `redirect(ROUTES.AUTH.LOGIN)`, 404 → `notFound()`). Rethrow everything else to `error.tsx`.
- Never cache user-specific responses: use `{ cache: "no-store" }`. Public, login-independent data may use `{ next: { revalidate: 60 } }`.

## Zustand stores

- File `[도메인].store.ts`, hook `use[Domain]Store`, actions `동사 + 명사` (`setUser`, `addItem`, `clearCart`). Put stores in `shared/stores/` by default. A store used by only one slice goes at that slice's root.
- Choosing a tool: server data → TanStack Query. UI state (modal, sidebar) → Zustand. Auth flag and global settings (language) → Zustand + persist. Forms → React Hook Form with `zodResolver` (schema in `shared/schemas/*.schema.ts`) and `Controller` for DS inputs; plain `useState` only for a single input that is not a form. Theme is not managed in Zustand; the DS `ThemeProvider` handles it.
- Middleware nests `devtools(persist(...), { name: "<Domain>Store" })`, devtools outermost.
- Stores hold only UI-derived state and flags. Never copy server data into a store; the query cache is the source of truth. Tokens live only in cookies, so the auth store keeps just `isAuthenticated`.
- Never `await` an API call inside a store action. The mutation owns the call and its loading and error state. In its `onSuccess`, call a synchronous store action that flips a flag. Don't add `isSubmitting` to a store.
- Never call `getState()` or `setState()` in RSC, Server Actions or `src/proxy.ts`. Stores are module singletons shared across requests.
- For a new persist store: set `skipHydration: true`, set a `hasHydrated` flag in `onRehydrateStorage`, and call `persist.rehydrate()` in a `useEffect` in Providers. Treat `!hasHydrated` as "not restored yet", not as "unauthenticated".
