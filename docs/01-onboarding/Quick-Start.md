# Quick Start (5분 요약)

📍 **위치**: [홈](../00-README.md) > [온보딩](../01-onboarding/) > Quick Start

> 💡 **핵심만 빠르게** - 자세한 내용은 각 섹션 참조

---

## 📋 목차

- [폴더 구조 핵심](#폴더-구조-핵심)
- [파일 네이밍 규칙](#파일-네이밍-규칙)
- [컴포넌트 작성 순서](#컴포넌트-작성-순서)
- [Server vs Client Component](#server-vs-client-component)
- [Next.js 16에서 달라진 점](#nextjs-16에서-달라진-점)
- [스타일 작성 (Tailwind v4 + 디자인 토큰)](#스타일-작성-tailwind-v4--디자인-토큰)
- [TSDoc 필수 항목](#tsdoc-필수-항목)
- [@itandsy/design-system 주요 컴포넌트](#itandsydesign-system-주요-컴포넌트)
- [자주 하는 실수](#자주-하는-실수)

---

## 폴더 구조 핵심

```
src/
├── app/                # 라우팅 (App Router 페이지, layout, providers)
├── layouts/            # 레이아웃 컴포넌트
├── features/           # 비즈니스 기능 (auth, chat, post...)
├── entities/           # 도메인 모델 (타입, API, 쿼리 훅)
├── shared/             # 공통 유틸, 훅, 설정 (ui/lib/stores/types 포함)
├── mocks/              # MSW 목킹 인프라 (레이어 아님 — app에서만 참조)
├── assets/             # import해서 쓰는 아이콘·이미지
├── instrumentation.ts  # 서버 계측 훅 (에러 모니터링 연결 지점)
├── proxy.ts            # 요청 가로채기 (구 middleware.ts)
└── svg.d.ts            # SVG → React 컴포넌트 import 타입
```

- **의존성 방향**: `app → layouts → features → entities → shared` (widgets 레이어 없음, 역방향 import 금지)
- **경로 별칭**: `@/*` (예: `@/shared/utils/format.util`)

[자세한 폴더 구조 보기](../02-architecture/폴더-구조.md)

---

## 파일 네이밍 규칙

| 유형             | 규칙                             | 예시                                |
| ---------------- | -------------------------------- | ----------------------------------- |
| 폴더             | kebab-case                       | `user-profile/`                     |
| 컴포넌트         | PascalCase                       | `UserProfile.tsx`                   |
| 범용 훅/유틸/API | kebab-case                       | `use-debounce.ts`, `date.util.ts`   |
| 슬라이스 훅      | `<도메인>.query.ts/.mutation.ts` | `user.query.ts`, `auth.mutation.ts` |
| 타입             | kebab-case + `.type.ts`          | `user.type.ts`                      |

[전체 네이밍 규칙 보기](../03-naming-conventions/네이밍-규칙-총정리.md)

---

## 컴포넌트 작성 순서

```tsx
// 1. 'use client' (필요시)
"use client";

// 2. Import (React → 외부 → 내부(@/) → 타입)
import { useState } from "react";
import { SolidPrimary } from "@itandsy/design-system";
import { useAuthStore } from "@/shared/stores/auth.store";
import type { Props } from "./Component.type";

// 3. 상수 (컴포넌트 외부)
const MAX_LENGTH = 100;

// 4. 컴포넌트
// - React 19: ref는 일반 prop으로 받음 (forwardRef 불필요)
// - React Compiler 활성: useMemo/useCallback/React.memo를 손으로 넣지 않음 (컴파일러가 처리)
const Component = ({ prop }: Props) => {
  // 4-1. Hooks
  // 4-2. 함수
  // 4-3. useEffect
  // 4-4. return
};

// 5. Export
export default Component;
```

[상세 컴포넌트 구조 보기](../06-code-style/컴포넌트-구조.md)

---

## Server vs Client Component

| Server Component (기본값) | Client Component (`'use client'` 필요) |
| ------------------------- | -------------------------------------- |
| 데이터 페칭               | useState, useEffect                    |
| 백엔드 리소스 접근        | onClick 등 이벤트 핸들러               |
| 민감한 정보 처리          | 브라우저 API (window, localStorage)    |

```tsx
// ⚡ Next.js 16: 요청 API는 전부 비동기 — await 필수
import { cookies, headers } from "next/headers";

const Page = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params; // params도 Promise
  const cookieStore = await cookies();
  const headerList = await headers();
  // ...
};
```

[Server vs Client 상세 가이드](../07-nextjs-specific/Server-vs-Client-Component.md)

---

## Next.js 16에서 달라진 점

| 항목                             | 이전 (Next.js 14)    | 현재 (Next.js 16)                                                    |
| -------------------------------- | -------------------- | -------------------------------------------------------------------- |
| 미들웨어                         | 루트 `middleware.ts` | `src/proxy.ts` + `export function proxy`                             |
| `cookies()`/`headers()`/`params` | 동기 호출            | **await 필수** (async request APIs)                                  |
| 빌드                             | webpack              | Turbopack 기본                                                       |
| 린트                             | `next lint`          | 폐지 - `pnpm lint`로 eslint 직접 실행                                |
| HTTP (브라우저)                  | 개별 fetch 호출      | **공용 `axiosInstance`** (`@/shared/lib/axios` — 인증 인터셉터 포함) |
| HTTP (서버 컴포넌트)             | 개별 fetch 호출      | **`serverFetch`** (`@/shared/lib/server-fetch` — server-only)        |

[프록시 (구 미들웨어) 상세 보기](../07-nextjs-specific/프록시.md)

---

## 스타일 작성 (Tailwind v4 + 디자인 토큰)

- `tailwind.config` 파일이 **없습니다** (CSS-first). 토큰은 `globals.css`의 `@import "@itandsy/design-system/theme.css"`가 공급합니다.
- 색상/타이포/간격은 **토큰 유틸**로 작성하세요: `bg-primary-normal`, `text-label-normal`, `text-body1-normal-bold`, `pt-webResponsive-top`, `rounded-dialog`, `shadow-normal`
- 클래스 병합은 `@itandsy/design-system`의 `cn()`을 사용하세요.

```tsx
// ❌ dark: variant 금지 — 다크모드는 :root[data-theme] 캐스케이드로 자동 전환됩니다
<div className="bg-white dark:bg-gray-900 text-black dark:text-white" />

// ✅ 시맨틱 토큰만 쓰면 라이트/다크가 자동으로 따라옵니다
<div className="bg-background-normal-normal text-label-normal" />
```

> 💡 `pt-webResponsive-top` 같은 반응형 spacing 토큰은 `sm:`/`md:` 접두사 없이도 뷰포트에 따라 값이 자동으로 변합니다.

---

## TSDoc 필수 항목

```tsx
/**
 * 컴포넌트 한 줄 설명
 *
 * @param props - Props 설명
 * @example
 * <Component prop="value" />
 */
```

[TSDoc 작성 규칙 보기](../05-documentation/TSDoc-작성-규칙.md)

---

## @itandsy/design-system 주요 컴포넌트

| 컴포넌트            | 용도            | 사용법                                                                 |
| ------------------- | --------------- | ---------------------------------------------------------------------- |
| `SolidPrimary`      | 주요 버튼       | `<SolidPrimary onClick={handleSave}>저장</SolidPrimary>`               |
| `OutlinedAssistive` | 보조/취소 버튼  | `<OutlinedAssistive onClick={handleCancel}>취소</OutlinedAssistive>`   |
| `TextField`         | 한 줄 입력      | `<TextField label="이름" value={value} onChange={setValue} />`         |
| `TextBox`           | 여러 줄 입력    | `<TextBox label="소개" value={value} onChange={setValue} />`           |
| `Dialog`            | 모달 다이얼로그 | `<Dialog open={open} onOpenChange={setOpen} heading="알림" />`         |
| `toast`             | 토스트 알림     | `toast({ label: "저장되었습니다" })` (`<Toaster />`는 Providers에 1회) |

> 💡 정본(canonical)은 `<Button variant="solid" intent="primary">` 방식이며, `SolidPrimary`는 사전바인딩 별칭입니다. 버튼 텍스트는 **children**으로 전달합니다 (구버전 `label` prop 방식과 다름).

[전체 컴포넌트 가이드 보기](../09-libraries/optional/itandsy-design-system.md)

---

## 자주 하는 실수

| ❌ 하지 마세요                                | ✅ 이렇게 하세요                                         |
| --------------------------------------------- | -------------------------------------------------------- |
| `<SolidPrimary label="저장" />` (구버전 방식) | `<SolidPrimary>저장</SolidPrimary>` (children으로 전달)  |
| `onChange={(e) => setValue(e.target.value)}`  | `onChange={setValue}` (TextField/TextBox는 값 직접 전달) |
| `const { id } = params`                       | `const { id } = await params` (Next.js 16)               |
| `forwardRef`로 ref 전달                       | ref를 일반 prop으로 받기 (React 19)                      |
| 근거 없는 습관적 `useMemo`/`useCallback`      | 참조 안정성·비용이 확인된 곳에만 사용                    |
| `dark:bg-gray-900`                            | 시맨틱 토큰 사용 (`bg-background-normal-normal`)         |
| 슬라이스에서 fetch/새 axios 인스턴스 생성     | 공용 `axiosInstance` 사용 (`@/shared/lib/axios`)         |
| 서버 컴포넌트에서 `axiosInstance` 호출        | `serverFetch` 사용 (`@/shared/lib/server-fetch`)         |
| `npm install`, `npx ...`                      | `pnpm install`, `pnpm dlx ...`                           |
| 페이지 전체에 `'use client'`                  | Client는 리프 컴포넌트에만                               |
| import 순서 무시                              | React → 외부 → 내부(`@/`) → 타입                         |

---

## 다음 단계

코드를 작성할 준비가 되셨나요? 아래 템플릿을 사용하세요:

- **[복사용 템플릿](./복사용-템플릿.md)** - 컴포넌트, 훅, API 함수, Query, Mutation 템플릿

---

**관련 문서**:

- [신입 개발자 가이드](./신입-개발자-가이드.md)
- [복사용 템플릿](./복사용-템플릿.md)
- [컴포넌트 구조](../06-code-style/컴포넌트-구조.md)

**최종 업데이트**: 2026년 7월 16일
