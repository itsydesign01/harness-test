# 06 · 파일 구조 · 네이밍 · 전체 요약

> **시리즈:** [목차로 돌아가기 → 00-INDEX.md](./00-INDEX.md)
> **이전 파일:** [05-real-components.md](./05-real-components.md)
> **스택 기준:** Next.js 16 (App Router · Turbopack) · React 19.2 · Tailwind v4.3 · pnpm

---

## 📋 목차

- [15. 추천 파일 구조 & 네이밍 컨벤션](#15-추천-파일-구조--네이밍-컨벤션)
- [16. 전체 패턴 요약](#16-전체-패턴-요약)

---

## 15. 추천 파일 구조 & 네이밍 컨벤션

### 파일 구조

프로젝트는 **FSD (Feature-Sliced Design)** 아키텍처를 따릅니다.
import 방향은 `app → layouts → features → entities → shared` 한 방향(widgets 레이어는 미사용).

```
src/
├── app/                          # Next.js 16 App Router (Turbopack 기본 빌드)
│   ├── (auth)/                   # 그룹 라우트 (URL에 포함 안 됨)
│   │   ├── login/page.tsx
│   │   └── signup/page.tsx
│   ├── globals.css               # @import "tailwindcss" + DS theme.css/styles.css
│   │                             #   (Tailwind v4 — tailwind.config 파일 없음)
│   ├── layout.tsx                # next/font(Pretendard) + <ThemeScript /> + 브랜드 토큰 SSR 주입
│   ├── providers/
│   │   └── Providers.tsx         # QueryProvider + ThemeProvider + Toaster
│   ├── loading.tsx
│   ├── error.tsx
│   └── not-found.tsx
│
├── proxy.ts                      # 구 middleware.ts의 대체 — export function proxy
│                                 #   (Next 16 개명 · 상세: docs/07-nextjs-specific/프록시.md)
│
├── layouts/                      # 페이지 골격 (헤더·사이드바·네비게이션 조합)
│
├── features/                     # 비즈니스 기능 단위
│   └── auth/
│       ├── index.ts
│       ├── LoginForm.tsx
│       └── auth.mutation.ts
│
├── entities/                     # 도메인 엔티티 (API 타입, Query)
│   └── user/
│       ├── index.ts
│       ├── user.api.ts           # @/shared/lib/axios의 axiosInstance 사용
│       ├── user.query.ts
│       └── user.type.ts
│
├── shared/                       # 공유 리소스 (레이어 간 공통)
│   ├── ui/                       # DS에 없는 프로젝트 전용 UI만 (DS 중복 구현 금지)
│   │   ├── index.ts
│   │   ├── CommonDialog.tsx
│   │   ├── EmptyState.tsx
│   │   └── FieldErrorText.tsx
│   │
│   ├── hooks/                    # 커스텀 훅
│   │   ├── index.ts
│   │   ├── use-debounce.ts
│   │   └── use-local-storage.ts
│   │
│   ├── lib/                      # 외부 연동·설정
│   │   ├── index.ts              # ⚠️ axios.ts는 부작용 모듈이라 배럴에서 재수출하지 않음
│   │   ├── axios.ts              # 공용 axiosInstance (Bearer 자동 첨부·401 갱신 인터셉터)
│   │   └── query-client.tsx      # QueryClient + QueryProvider
│   │
│   ├── config/
│   │   └── theme.ts              # DS ThemeProvider customTokens (customThemeTokens)
│   │
│   ├── utils/                    # 유틸리티 함수
│   │   ├── index.ts              # ⚠️ cn()은 만들지 않음 — @itandsy/design-system의 cn 사용
│   │   ├── cookie.util.ts
│   │   └── format.util.ts
│   │
│   ├── types/                    # 공통 타입 정의
│   │   ├── index.ts
│   │   ├── common.type.ts
│   │   └── pagination.type.ts
│   │
│   ├── stores/                   # Zustand 전역 상태
│   │   ├── auth.store.ts
│   │   └── ui.store.ts
│   │
│   ├── schemas/                  # Zod 폼 스키마
│   │   └── auth.schema.ts
│   │
│   └── constants/                # 공통 상수
│       ├── index.ts
│       ├── api.constant.ts
│       ├── auth.constant.ts
│       ├── query-keys.constant.ts
│       └── routes.constant.ts
│
└── svg.d.ts                      # 전역 d.ts (svg import를 React 컴포넌트로)
```

### index.ts — Clean Export 패턴

```ts
// src/shared/ui/index.ts
// 외부에서 import할 때 내부 파일 경로를 몰라도 됨

export { LoadingButton } from "./LoadingButton";
export type { LoadingButtonProps } from "./LoadingButton";

// 사용하는 쪽에서:
import { LoadingButton } from "@/shared/ui"; // ✅ 깔끔
// import { LoadingButton } from "@/shared/ui/LoadingButton"; ❌ 내부 경로 노출
```

### 네이밍 컨벤션

```
컴포넌트 파일: PascalCase
  LoadingButton.tsx, Modal.tsx, ProductCard.tsx

훅 파일: kebab-case (use- 접두사)
  use-debounce.ts, use-local-storage.ts

유틸 파일: kebab-case + .util 접미사
  format.util.ts, cookie.util.ts

타입 파일: [컴포넌트명].type.ts (단수)
  Button.type.ts, Modal.type.ts

상수 파일: kebab-case + .constant 접미사
  api.constant.ts, auth.constant.ts, query-keys.constant.ts, routes.constant.ts

타입 이름: PascalCase
  type ButtonProps = ...
  type UserProfile = ...
  interface ApiResponse<T> = ...

상수: UPPER_SNAKE_CASE
  const MAX_RETRY_COUNT = 3;
  const API_BASE_URL = "https://...";

컴포넌트 props 타입: [컴포넌트명]Props
  type LoadingButtonProps = ...
  type ModalProps = ...
  (React 19 — ref는 props 타입 안에 일반 prop으로: ref?: React.Ref<HTMLButtonElement>)

ref handle 타입: [컴포넌트명]Handle (useImperativeHandle 사용 시)
  type DialogHandle = { open: () => void; close: () => void; }
```

### tsconfig.json — Path Alias 설정

```json
// tsconfig.json (실물 — baseUrl 없이 paths 한 줄만 사용)
{
  "compilerOptions": {
    "paths": {
      // app/shared/entities/features/layouts/assets/mocks 전 세그먼트가 이 한 줄로 커버된다 —
      // 세그먼트별 별칭을 다시 추가하지 말 것.
      "@/*": ["./src/*"]
    }
  }
}
```

```tsx
// Path alias 덕분에 상대 경로 지옥 탈출
import { CommonDialog } from "@/shared/ui"; // ✅
import { axiosInstance } from "@/shared/lib/axios"; // ✅ (부작용 모듈이라 배럴 대신 직접 경로)
import { useDebounce } from "@/shared/hooks"; // ✅

// ❌ 이런 거 안 해도 됨
import { CommonDialog } from "../../../../shared/ui/CommonDialog";
```

---

## 16. 전체 패턴 요약

### 문제 → 해결책 한눈에 보기

```
문제                                    해결책
───────────────────────────────────────────────────────────────────────────────
Tailwind 클래스 충돌                → cn() — @itandsy/design-system 제공 (직접 안 만듦)
variant 관리가 복잡 & 타입 없음     → tailwind-variants(tv) — CVA 아님
button 속성 타입 일일이 작성        → HTMLButtonAttributes 상속
ref 전달                            → React 19: ref는 일반 prop (forwardRef 불필요)
ref로 메서드 노출하고 싶음          → useImperativeHandle (여전히 유효)
props 폭발 (Modal, Tabs 등)         → Compound Pattern + Context (DS도 Compound+Flat)
Button 스타일을 Link에 입히기       → asChild (DS Button 내장)
다양한 HTML 태그에 스타일 공유      → Polymorphic Component
useMediaQuery → 깜빡임 & SSR 불가   → Tailwind sm: md: lg: + DS webResponsive-* 토큰
화면 너비 기준 반응형 한계          → Container Queries — Tailwind v4 내장 (@container)
서버에서 기기 분기 필요             → await headers() — Next 16 async request API
스크린 리더/키보드 접근 안 됨       → aria-*, role, tabIndex, useId
모달 포커스가 뒤로 탈출             → DS Dialog/BottomSheet (Radix Focus Trap 내장)
컴포넌트 진입/퇴장 애니메이션       → Framer Motion AnimatePresence
부모 리렌더에 자식이 따라 리렌더    → 비용이 확인되면 React.memo (Compiler 미도입)
비싼 계산을 매 렌더마다 반복        → useMemo로 수동 메모이제이션 (Compiler 미도입)
번들 크기가 너무 큼                 → next/dynamic / React.lazy + Suspense
에러로 앱 전체가 깨짐               → error.tsx (세그먼트 경계) + react-error-boundary
다크모드 구현                       → :root[data-theme] 캐스케이드 (dark: variant 금지)
테마 시스템                         → DS theme.css 시맨틱 토큰 + globals.css @theme 확장
```

### 난이도별 & 우선순위 로드맵

```
🟢 1단계 — 바로 적용 (오늘부터)
   ├─ DS 컴포넌트 import (Button·Toast·Tooltip — 직접 만들지 않기)
   ├─ cn() — @itandsy/design-system에서 import
   ├─ 시맨틱 토큰 유틸 (bg-primary-normal 등 — 다크모드가 공짜)
   └─ HTMLAttributes 타입 상속

🟡 2단계 — 프로젝트 전용 컴포넌트 만들 때
   ├─ tv(tailwind-variants)로 variant 관리
   ├─ React 19 ref prop (forwardRef 없이 React Hook Form 연동)
   ├─ useId (접근성 ID 관리)
   └─ webResponsive-* 반응형 토큰 체계화 (브레이크포인트 접두사 불필요)

🟠 3단계 — 복잡한 컴포넌트 구현 시
   ├─ Compound Pattern (Modal, Tabs, Accordion — DS와 같은 이중 표면)
   ├─ asChild 패턴 (Link + Button 조합)
   ├─ Container Queries (v4 내장 @container)
   └─ error.tsx + react-error-boundary

🔴 4단계 — 라이브러리/프로덕션 수준
   ├─ Polymorphic Component (Text, Heading 시스템)
   ├─ useImperativeHandle (명령형 제어)
   ├─ Framer Motion 애니메이션 시스템
   └─ 수동 메모이제이션 최적화 (React DevTools Profiler로 측정 후에만)
```

### 핵심 라이브러리 목록

```bash
# ✅ 이미 보일러플레이트에 포함 — 설치 불필요
#   @itandsy/design-system    → cn(), Button/Dialog/Tooltip/toast (Radix·Focus Trap 내장)
#   tailwindcss v4.3          → Container Queries 내장 (@tailwindcss/container-queries 불필요)
#   @tanstack/react-query v5  → 비동기 상태
#   zustand v5                → 클라이언트 전역 상태
#   react-hook-form + zod + @hookform/resolvers → 폼 상태·스키마 검증
#   clsx / tailwind-merge / CVA → 필요 없음 (cn은 DS, variant는 tv)

# 프로젝트 전용 컴포넌트의 variant 관리
pnpm add tailwind-variants

# 애니메이션
pnpm add framer-motion

# 에러 처리 (위젯 단위 경계 — 세그먼트 단위는 error.tsx로 충분)
pnpm add react-error-boundary

# 선택 — 직접 asChild 패턴을 구현할 때만
pnpm add @radix-ui/react-slot
```

---

> **마지막 한마디:** 이 모든 패턴을 처음부터 다 쓸 필요는 없습니다.
> 프로젝트가 커지면서 "아 이 부분이 불편하네"라고 느끼는 순간이 바로
> 해당 패턴을 도입할 타이밍입니다. 패턴은 문제를 해결하기 위한 도구이지,
> 그 자체가 목적이 아닙니다. 😊

**최종 업데이트**: 2026년 8월 25일
