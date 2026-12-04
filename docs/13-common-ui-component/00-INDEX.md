# React / Next.js 공통 UI 컴포넌트 완전 정복 — 목차

> Tailwind CSS v4 + `@itandsy/design-system` 기초부터 실무 최고 수준의 컴포넌트 설계까지.
> 총 6개 파일로 분리되어 있습니다.
>
> **스택 기준**: Next.js 16 (App Router) · React 19.2 · Tailwind v4.3 (CSS-first) · pnpm

---

## 📁 파일 구성

| 파일                         | 내용                                     | 섹션  |
| ---------------------------- | ---------------------------------------- | ----- |
| `01-fundamentals.md`         | 기초 세팅 & TypeScript 타입              | 1~4   |
| `02-component-patterns.md`   | 컴포넌트 패턴 3종                        | 5~7   |
| `03-responsive-a11y.md`      | 반응형 & 접근성                          | 8~9   |
| `04-animation-theme-perf.md` | 애니메이션 · 다크모드 · 성능 · 에러 처리 | 10~13 |
| `05-real-components.md`      | 실전 완성형 컴포넌트 예제                | 14    |
| `06-structure-summary.md`    | 파일 구조 · 네이밍 · 전체 요약           | 15~16 |

---

## 🗺 전체 목차

### 01 · 기초 & 타입

1. [기초 세팅 — `cn()` 유틸 (@itandsy/design-system 제공)](./01-fundamentals.md)
2. [Variant 시스템 — tailwind-variants(`tv`) 패턴](./01-fundamentals.md)
3. [TypeScript 타입 패턴](./01-fundamentals.md)
4. [Ref 전달 — React 19의 ref prop & useImperativeHandle](./01-fundamentals.md)

### 02 · 컴포넌트 패턴

5. [Compound Pattern — 복합 컴포넌트](./02-component-patterns.md)
6. [asChild 패턴 — 렌더링 위임](./02-component-patterns.md)
7. [Polymorphic Component — 다형성 컴포넌트](./02-component-patterns.md)

### 03 · 반응형 & 접근성

8. [반응형 구현 — Tailwind prefix + `webResponsive-*` 토큰](./03-responsive-a11y.md)
9. [접근성 (a11y) — 실무 필수 패턴](./03-responsive-a11y.md)

### 04 · 애니메이션 · 테마 · 성능

10. [애니메이션 패턴](./04-animation-theme-perf.md)
11. [다크모드 & 테마 시스템 — `:root[data-theme]` 캐스케이드](./04-animation-theme-perf.md)
12. [성능 최적화 — 선별적 메모이제이션 기준](./04-animation-theme-perf.md)
13. [에러 처리 패턴](./04-animation-theme-perf.md)

### 05 · 실전 예제

14. [실전 컴포넌트 — Button / Toast / Tooltip](./05-real-components.md)

### 06 · 구조 & 요약

15. [추천 파일 구조 & 네이밍 컨벤션](./06-structure-summary.md)
16. [전체 패턴 요약 & 로드맵](./06-structure-summary.md)

---

## ⚡ 빠른 참조 — 문제별 해결책

| 문제                       | 파일 | 해결책                                             |
| -------------------------- | ---- | -------------------------------------------------- |
| Tailwind 클래스 충돌       | `01` | `cn()` — `@itandsy/design-system`에서 import       |
| variant 관리 복잡          | `01` | `tv()` (tailwind-variants)                         |
| button 속성 타입 귀찮음    | `01` | `HTMLAttributes` 상속                              |
| ref 전달 안 됨             | `01` | React 19 — ref를 일반 prop으로 (forwardRef 불필요) |
| props 폭발 (Modal 등)      | `02` | Compound Pattern                                   |
| Link에 Button 스타일       | `02` | `asChild`                                          |
| 태그 다양하게, 스타일 공유 | `02` | Polymorphic                                        |
| useMediaQuery → 깜빡임     | `03` | Tailwind prefix + `webResponsive-*` 토큰           |
| 컨테이너 기준 반응형       | `03` | Container Queries — Tailwind v4 내장               |
| 키보드/스크린리더 접근     | `03` | aria-\*, Focus Trap                                |
| 진입/퇴장 애니메이션       | `04` | Framer Motion                                      |
| 다크모드 구현              | `04` | `:root[data-theme]` 토큰 캐스케이드 (`dark:` 금지) |
| 불필요한 리렌더            | `04` | 측정 후 memo/useCallback (근거 없는 래핑 지양)     |
| 앱 전체 에러로 깨짐        | `04` | ErrorBoundary                                      |

---

## 📦 핵심 라이브러리 설치 한방에

보일러플레이트에 **이미 포함**되어 있어 설치가 필요 없는 것:

- `@itandsy/design-system` — `cn()` 유틸, Radix 기반 Dialog/Tooltip/BottomSheet 등, 디자인 토큰(theme.css)
- `tailwindcss` v4.3 — Container Queries 내장, `tailwind.config` 없음 (CSS-first)
- `@tanstack/react-query` v5, `zustand` v5
- `react-hook-form` + `zod` + `@hookform/resolvers` — 폼 상태·스키마 검증

```bash
# variant 시스템 — 라이브러리에 없는 컴포넌트를 직접 만들 때
pnpm add tailwind-variants

# asChild 패턴 직접 구현 시
pnpm add @radix-ui/react-slot

# 접근성 보조 — Focus Trap이 필요한 커스텀 오버레이용
pnpm add focus-trap-react

# 애니메이션
pnpm add framer-motion

# 에러 처리
pnpm add react-error-boundary
```

```bash
# ❌ 더 이상 설치하지 않는 것 (구 스택 잔재)
# clsx, tailwind-merge              → cn()은 @itandsy/design-system이 export
# class-variance-authority (CVA)    → tailwind-variants(tv)로 대체
# @tailwindcss/container-queries    → Tailwind v4에 내장됨
```

> 💡 Dialog · Tooltip · Tabs · Toast 등은 `@itandsy/design-system`이 이미 제공합니다.
> **라이브러리에 있는 컴포넌트는 새로 만들지 말고 import**하고, 없는 것만 이 시리즈의 패턴으로 직접 만드세요.

> 📌 **이 시리즈의 코드는 패턴 설명용입니다.** 읽기 쉬우라고 `function Foo()` 형태로 쓴 예제가 많은데,
> 이 저장소에 실제로 코드를 넣을 때는 프로젝트 규약(**컴포넌트는 화살표 함수 + `export default`**,
> 훅·유틸은 named export)을 따르세요 — `eslint.config.mjs`가 `src/` 안에서 이를 강제하므로,
> 예제를 그대로 복사하면 lint 에러가 납니다. 규약은 [컴포넌트 구조](../06-code-style/컴포넌트-구조.md) 참고.

---

**최종 업데이트**: 2026년 8월 21일
