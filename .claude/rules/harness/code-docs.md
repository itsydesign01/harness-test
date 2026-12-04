---
paths:
  - "src/**/*.{ts,tsx}"
---

# Code documentation (TSDoc and comments)

These are shared harness rules. If a rule outside `.claude/rules/harness/` or the project's `CLAUDE.md` conflicts with one here, follow the project's rule.

Every exported component, function, hook and type gets a TSDoc block. At minimum it has a description. Add `@param`/`@returns` for most exports, and `@example`/`@throws`/`@see` for complex logic. The per-target requirements below take precedence over these minimums.

## Required content per target

- **Component**: one-line summary, then a detailed description (what it does, when to use it). Add `## 주요 기능` (optional) and `## 사용 시 주의사항` (when needed) sections. Then `@param props - ...`, `@example` (```tsx block) and `@see {@link ComponentNameProps}`. For a component without props, use the file-header TSDoc to describe its contract (e.g. it must be wrapped in `<Suspense>`).
- **Props type**: a type-level block (`ComponentName 컴포넌트의 Props 타입`). Each field states its purpose. Mark optional fields with `?` and give them `@default`. Add `@example` when usage isn't obvious. Callback fields say when they are called and document their arguments with `@param`. If the component takes `ref` (React 19: no `forwardRef`), declare `ref` in the Props type and document it.
- **Custom hook**: summary, detailed description, `## 주요 기능`, `@param` for each parameter, `@returns` (plus one `@returns field - ...` line per returned field), `@example` and `@see {@link RelatedType}`.
- **API function**: summary, which endpoint it calls, whether auth is required (the axios interceptor attaches Bearer and handles 401 refresh, so describe what happens when it is called while logged out), cache policy, `@param`, `@returns`, one `@throws {Type} <status> - <description>` per possible error, `@example` and `@see` for the request/response types.
- **Utility function**: summary, detail only if needed, `@param`, `@returns` and `@example`.
- Generic parameters: `@typeParam T - ...`.
- Function parameter defaults go inline in `@param`, e.g. `@param delay - 지연 시간 (ms, 기본값: 300)`.
- Make sure `@example` code actually works.

## Memoization comments

React Compiler is on. If you hand-wrap something in `useMemo`/`useCallback` anyway, leave a TSDoc or inline comment explaining why the compiler is not enough (e.g. an external library's referential-identity contract).

## Inline comments and section dividers

- Explain complex logic step by step with inline comments (`// 1. ...`, `// 2. ...`).
- Give internal functions inside a hook their own `/** */` block with `@param`.
- Split complex files into logical sections with this exact divider:

```typescript
// ============================================
// 1. Import
// ============================================
```

- Use this standard section order where it applies: `1. Import`, `2. 상수 (컴포넌트 외부)`, `3. 컴포넌트`, `4. Hooks`, `5. 핸들러 함수`, `6. useEffect`, `7. 렌더링`.
