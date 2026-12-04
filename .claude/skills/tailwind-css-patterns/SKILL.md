---
name: tailwind-css-patterns
description: Provides comprehensive Tailwind CSS utility-first styling patterns including responsive design, layout utilities, flexbox, grid, spacing, typography, colors, and modern CSS best practices. Use when styling React/Vue/Svelte components, building responsive layouts, implementing design systems, or optimizing CSS workflow.
allowed-tools: Read, Write, Edit, Glob, Grep, Bash
---

# Tailwind CSS Development Patterns

Expert guide for building modern, responsive user interfaces with Tailwind CSS utility-first framework. Covers v4.1+ features including CSS-first configuration, custom utilities, and enhanced developer experience.

## ⚠️ 이 저장소에서의 우선 규칙 (일반 패턴보다 우선한다)

이 스킬의 나머지 내용은 범용 Tailwind 지식이다. 아래와 충돌하면 **아래가 이긴다**.

| 항목 | 이 저장소 |
|---|---|
| 설정 | **Tailwind v4 CSS-first** — `tailwind.config.js`가 없다. 토큰은 `src/app/globals.css`의 **3-import + 레이어 격리**(`@layer theme, base, components, itandsy, utilities;` 선언 → `tailwindcss` → DS `theme.css` → DS `styles.css` **`layer(itandsy)`**)로 들어온다. DS `fonts.css`는 쓰지 않는다(글꼴은 `next/font/local`) |
| 색·타이포·radius | `@itandsy/design-system` **시맨틱 토큰 유틸**(`bg-primary-normal`, `text-label-normal`, `text-body1-normal-bold`, `rounded-largeButton`). Tailwind 기본 팔레트(`gray-500`·`indigo-600`)·하드코딩 hex 금지 |
| 다크모드 | **`dark:` 클래스 금지** — `.claude/hooks/quality-check.js`가 exit 2로 차단. 테마는 `:root[data-theme]` CSS 변수로 자동 전환된다 |
| spacing | `webResponsive-*` 토큰(예: `pt-webResponsive-top`) — 브레이크포인트 접두사 불필요 |
| 클래스 병합 | 항상 `cn()` (`@itandsy/design-system`에서 import) |
| 컴포넌트 | 버튼·인풋·오버레이 등은 DS에서 import. 유틸리티로 재구현 금지 |

## Overview

Provides actionable patterns for responsive, accessible UIs with Tailwind CSS v4.1+. Covers utility composition, component patterns, and performance optimization.

## When to Use

- Styling React/Vue/Svelte components
- Building responsive layouts and grids
- Implementing design systems
- Optimizing CSS workflow

## Quick Reference

### Responsive Breakpoints

이 저장소는 DS `theme.css`가 등록한 브레이크포인트를 쓴다 (Tailwind 기본값 640/768/1024가 **아니다**). Tailwind preset이 아니라 `@theme` 등록으로 토큰이 들어온다.

| Prefix | Min Width | Description |
|--------|-----------|-------------|
| `xs:` | 0px | Mobile — DS `theme.css`에 없어 `globals.css`가 `@theme { --breakpoint-xs: 0px; }`로 직접 선언 |
| `sm:` | 600px | Small screens |
| `md:` | 992px | Tablets |
| `lg:` | 1200px | Desktops |
| `detail-desktop:` | 1366px | 커스텀 |

### Common Patterns

```html
<!-- Center content -->
<div class="flex items-center justify-center min-h-screen">
  Content
</div>

<!-- Responsive grid -->
<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
  <!-- Items -->
</div>

<!-- Card component — 색·타이포는 DS 시맨틱 토큰 -->
<div class="bg-background-normal-normal rounded-largeButton shadow-normal p-6">
  <h3 class="text-heading2-bold text-label-normal">Title</h3>
  <p class="text-body1-normal-regular text-label-alternative">Description</p>
</div>
```

## Instructions

1. **Start Mobile-First**: Write base styles for mobile, add responsive prefixes (`sm:`, `md:`, `lg:`) for larger screens
2. **Use Design Tokens**: Leverage Tailwind's spacing, color, and typography scales
3. **Compose Utilities**: Combine multiple utilities for complex styles
4. **Extract Components**: Create reusable component classes for repeated patterns
5. **Configure Theme**: CSS-first `@theme`만 사용 — 이 저장소에 `tailwind.config.js`를 만들지 않는다 (DS `theme.css`가 토큰 정본)
6. **Verify Changes**: Test at each breakpoint using DevTools responsive mode. Check for visual regressions and accessibility issues before committing.

## Examples

### Responsive Card Component

색·타이포·radius·그림자는 DS 시맨틱 토큰, 클래스 병합은 `cn()`, 버튼은 DS 컴포넌트를 쓴다.

```tsx
import { cn, SolidPrimary } from "@itandsy/design-system";

function ProductCard({ product, className }: { product: Product; className?: string }) {
  return (
    <div
      className={cn(
        "bg-background-normal-normal rounded-largeButton shadow-normal overflow-hidden sm:flex",
        className
      )}
    >
      <img className="h-48 w-full object-cover sm:h-auto sm:w-48" src={product.image} alt="" />
      <div className="p-6">
        <h3 className="text-body1-normal-bold text-label-normal">{product.name}</h3>
        <SolidPrimary className="mt-4">Add to Cart</SolidPrimary>
      </div>
    </div>
  );
}
```

### 테마 대응 (시맨틱 토큰)

```html
<div class="bg-background-normal-normal text-label-normal">
  <h1 class="text-heading1-bold">Title</h1>
</div>
```

같은 클래스가 `:root[data-theme]` 값에 따라 자동 전환된다 — `dark:` variant를 붙이지 않는다.

### Form Input

입력 요소는 유틸리티로 재구현하지 않고 DS `TextField`/`TextBox`를 import한다.
오류 문구도 DS가 `negative` prop으로 링·문구·`aria-invalid`까지 렌더하므로 별도 오류 텍스트를 덧붙이지 않는다.

```tsx
import { TextField } from "@itandsy/design-system";

<TextField
  id="email"
  label="이메일"
  value={email}
  onChange={setEmail}
  placeholder="you@example.com"
  negative={errors.email?.message}
/>;
```

DS가 오류 표시를 제공하지 않는 필드(`SelectBox`·`CheckBox`·커스텀 필드)에만
`FieldErrorText`(`src/shared/ui`)를 쓰고 입력의 `ariaDescribedBy`로 연결한다.

## Best Practices

1. **Consistent Spacing**: `webResponsive-*` 토큰 우선, 없으면 Tailwind spacing 스케일(4, 8, 12, 16 등)
2. **Color Palette**: DS 시맨틱 컬러 토큰만 사용 (Tailwind 기본 팔레트 금지)
3. **Component Extraction**: Extract repeated patterns into reusable components
4. **Utility Composition**: Prefer utility classes over `@apply` for maintainability
5. **Semantic HTML**: Use proper HTML elements with Tailwind classes
6. **Performance**: Ensure content paths include all template files for optimal purging
7. **Accessibility**: Include focus styles, ARIA labels, and respect user preferences (reduced-motion)

## Troubleshooting

### Classes Not Applying
- **import 순서**: `globals.css`의 3-import 순서(tailwindcss → DS theme.css → DS styles.css `layer(itandsy)`)와 맨 위 `@layer theme, base, components, itandsy, utilities;` 선언을 확인 (DS `fonts.css`는 import하지 않는다)
- **DS 유틸과의 우선순위**: DS `styles.css`의 베이스 유틸이 이길 수 있다 — `layer(itandsy)` 격리가 components 뒤·utilities 앞에 있는지 확인
- **dev 서버 재시작**: CSS 진입점(`globals.css`)을 고쳤으면 `pnpm dev`를 재시작 (v4는 content 설정이 없다)

### Responsive Styles Not Working
- **Order matters**: Responsive prefixes must come before non-responsive (e.g., `md:flex` not `flex md:flex`)
- **Check breakpoint values**: Verify breakpoints match your design requirements
- **DevTools**: Use browser DevTools responsive mode to test at each breakpoint

### 테마가 전환되지 않을 때
- **시맨틱 토큰 확인**: 팔레트 토큰(`bg-global-*`)이나 하드코딩 hex를 쓰면 전환되지 않는다
- **import 순서 확인**: `globals.css`의 DS `theme.css` → `styles.css` 순서가 맞는지
- **초기 깜빡임(FOUC)**: `<head>`의 `<ThemeScript />`가 담당 — `<html>`에 `dark` 클래스를 넣지 않는다

## Constraints and Warnings

- **Class Proliferation**: Long class strings reduce readability; extract into components
- **Content Paths**: Misconfigured paths cause classes to be purged in production
- **Arbitrary Values**: Use sparingly; prefer design tokens for consistency
- **Specificity Issues**: Avoid `@apply` with complex selectors
- **Dark Mode**: 이 저장소는 `dark:` variant를 쓰지 않는다 — 시맨틱 토큰 + `data-theme`
- **Browser Support**: Check Tailwind docs for compatibility notes

## References

- **[references/layout-patterns.md](references/layout-patterns.md)** — Flexbox, grid, spacing, typography, colors
- **[references/component-patterns.md](references/component-patterns.md)** — Cards, navigation, forms, modals, React patterns
- **[references/responsive-design.md](references/responsive-design.md)** — Responsive patterns, 테마(시맨틱 토큰), container queries
- **[references/animations.md](references/animations.md)** — Transitions, transforms, built-in animations, motion preferences
- **[references/performance.md](references/performance.md)** — Bundle optimization, CSS optimization, production builds
- **[references/accessibility.md](references/accessibility.md)** — Focus management, screen readers, color contrast, ARIA
- **[references/configuration.md](references/configuration.md)** — CSS-first config, JavaScript config, plugins, presets
- **[references/reference.md](references/reference.md)** — Additional reference materials

## External Resources

- [Tailwind CSS Docs](https://tailwindcss.com/docs)
- [Tailwind UI](https://tailwindui.com)
- [Tailwind Play](https://play.tailwindcss.com)
