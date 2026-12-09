---
paths:
  - "**/__tests__/**"
  - "**/*.test.{ts,tsx}"
  - "src/mocks/**"
  - "vitest.config.mts"
  - "vitest.setup.ts"
---

# Testing (Vitest + Testing Library + MSW)

These are shared harness rules. If a rule outside `.claude/rules/harness/` or the project's `CLAUDE.md` conflicts with one here, follow the project's rule.

`vitest.config.mts` and `vitest.setup.ts` are the source of truth for setup.

## What to test

- **Components**: what the user sees (roles, text, interaction). Do not test class names, internal state or implementation details.
  Query in this order: `getByRole` → `getByLabelText` → `getByText` → `getByTestId` (only when nothing else finds it; that usually means the markup lacks a role or label). Interact with `userEvent` (`const user = userEvent.setup(); await user.click(...)`), not `fireEvent`.
- **Hooks**: test with `renderHook`, and wrap every call that changes state in `act`. Check the initial value, state changes, reference stability and error cases. Do not test how many times `useState` is called.
- **Query/Mutation hooks**: the full path from the network boundary, with MSW controlling the responses. Never stub the API function.
- **Utils**: input to output, boundary values and invalid input. Do not test to hit branch-coverage numbers.
- **DS components**: do not test them at all (the library owns them).
- Use MSW, not module stubs. Mocking axios with `vi.mock` bypasses the interceptors, the auth header and response-envelope unwrapping.

## Files

- Put tests in a `__tests__/` folder in the same directory as the target. This also applies to checkers under `scripts/`.
- Name the file after the target: `ComponentName.test.tsx` or `hook-name.test.ts`.
- Write `describe`/`it` text in Korean.
- Import `describe`/`it`/`expect` explicitly from `vitest` (globals are off).
- Tests may import `@/mocks` and higher layers.

## Network (MSW)

- `src/mocks/handlers.ts` is the single source of default handlers. Never edit it for one test. Override inside that test with `server.use(...)`, using `http`/`HttpResponse` from `msw`, `apiPath` from `@/mocks/handlers`, `server` from `@/mocks/node` and `API_ENDPOINTS` from `@/shared/constants`.
- `vitest.setup.ts` manages the lifecycle. `resetHandlers()` in `afterEach` reverts overrides.
- `onUnhandledRequest: "error"`: a request with no handler fails the test. When code starts calling a new endpoint, add its handler too.
- Query hooks: create a new `QueryClient` per test with `defaultOptions: { queries: { retry: false, gcTime: 0 } }`. A shared cache lets earlier results pass later tests, and enabled retries make failure cases time out.

## jsdom limits

jsdom does not support assigning `window.location` ("Not implemented: navigation"). For code that redirects, change the start URL with a file-top docblock so the test avoids that branch:

```ts
/**
 * @vitest-environment-options { "url": "http://localhost:3000/login" }
 */
```

`redirectToLogin()` returns early when the path is already `/login`. See `src/shared/lib/__tests__/axios.test.ts`.

## Running

- `pnpm test` runs once. CI runs it after lint, type-check and format, and before build. `pnpm test:watch` runs in watch mode. `pnpm test:coverage` writes a coverage report to `coverage/`.
- There is no coverage threshold. Do not write meaningless tests to raise the number. Mocking infrastructure, route files and type declarations are excluded from the denominator.
- Reference tests: `src/shared/lib/__tests__/axios.test.ts` (401 refresh), `src/shared/hooks/__tests__/use-toggle.test.ts` (hook), `src/shared/ui/__tests__/EmptyState.test.tsx` (component), `src/entities/user/__tests__/user.query.test.tsx` (Query hook).
