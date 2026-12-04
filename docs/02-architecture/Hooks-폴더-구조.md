# Hooks 폴더 구조 규칙

📍 **위치**: [홈](../00-README.md) > [아키텍처](../02-architecture/) > Hooks 폴더 구조

---

## 📋 목차

- [레이어별 hooks 배치 원칙](#레이어별-hooks-배치-원칙)
- [구조 예시](#구조-예시)
- [분류 기준](#분류-기준)
- [Export 패턴](#export-패턴)
- [사용 예시](#사용-예시)
- [안티패턴 — 흔히 하는 실수](#안티패턴--흔히-하는-실수)

---

## 레이어별 hooks 배치 원칙

훅이 어느 레이어에 속하는지는 **그 훅이 하는 일**에 따라 결정됩니다.

| 훅의 역할                                            | 속하는 레이어 | 파일                                     |
| ---------------------------------------------------- | ------------- | ---------------------------------------- |
| 도메인 조회 (`useQuery`, `useSuspenseQuery`)         | **entities**  | `entities/<도메인>/<도메인>.query.ts`    |
| 도메인 변경 (`useMutation`)                          | **features**  | `features/<도메인>/<도메인>.mutation.ts` |
| 비즈니스 로직과 무관한 일반 훅 (디바운스, 스크롤 등) | **shared**    | `shared/hooks/use-*.ts`                  |
| feature 액션 흐름용 일반 훅 (폼 상태, 필터 등)       | **features**  | 슬라이스 루트의 `use-*.ts` (필요시)      |

> 💡 **기본 규칙**: **조회는 entities, 변경은 features** — 슬라이스에 `hooks/` 세그먼트 폴더를 만들지 않습니다 (flat).

> 💡 **RSC 경계**: TanStack Query 훅(query/mutation)은 **클라이언트 컴포넌트 전용**입니다
> (`.query.ts`/`.mutation.ts` 파일 상단에 `"use client"` 선언). entities의 API 함수도
> `axiosInstance` 기반이라 브라우저 전용이므로 서버 컴포넌트에서 재사용할 수 없습니다 —
> 서버에서는 `serverFetch`(`@/shared/lib/server-fetch`)를 씁니다
> ([정본 패턴](../08-state-management/TanStack-Query-사용법.md#-서버-컴포넌트와의-역할-분담)).
> API 함수를 훅과 분리해 두는 이유는 queryFn·mutationFn에서 재사용하고 테스트를 쉽게 하기
> 위해서입니다.

---

## 구조 예시

### entities 내부 — 조회 훅만 존재

```
entities/user/
├── user.api.ts            # getMe, getUserProfile (axiosInstance GET)
├── user.query.ts          # useMeQuery, useUserProfileQuery ("use client")
├── user.type.ts           # User, UserProfile 타입
└── index.ts               # barrel export
```

### features 내부 — 변경 훅 + 일반 훅

```
features/auth/
├── auth.api.ts            # login 등 변경 API (axiosInstance POST/PUT/DELETE)
├── auth.mutation.ts       # useLoginMutation, useLogoutMutation ("use client")
├── use-login-form.ts      # 일반 훅 (폼 상태 관리 — 필요시)
├── LoginForm.tsx          # 액션 폼 컴포넌트
└── index.ts               # barrel export
```

---

## 분류 기준

### Query 훅 (`entities/<도메인>/<도메인>.query.ts`)

데이터 조회용 훅

- `useQuery`, `useSuspenseQuery`, `useInfiniteQuery` 등을 사용 (TanStack Query v5)
- 도메인 엔티티의 일부이므로 **entities**에 위치
- 예: `useMeQuery`, `useUserProfileQuery`, `usePostsQuery`

### Mutation 훅 (`features/<도메인>/<도메인>.mutation.ts`)

데이터 변경용 훅

- `useMutation`을 사용
- 사용자 액션의 일부이므로 **features**에 위치
- 예: `useLoginMutation`, `useCreatePostMutation`, `useDeleteChatSessionMutation`

### 일반 훅 (`shared/hooks/` 또는 슬라이스 루트)

TanStack Query와 무관한 커스텀 훅 — 파일명은 `use-*.ts`

- 특정 feature의 액션 흐름과 묶이는 훅 → 해당 슬라이스 루트
  - 예: `features/auth/use-login-form.ts`
- 비즈니스 도메인과 무관한 범용 훅 → `shared/hooks/`
  - 예: `useDebounce`, `useInfiniteScroll`, `useScrollRestore`

> 💡 **메모이제이션**: React Compiler가 켜져 있으므로 훅 반환값을 `useMemo`/`useCallback`으로
> 감싸지 않습니다. 참조 동일성은 컴파일러가 처리하며, 예외적으로 손으로 감쌌다면 그 이유를
> 주석으로 남기세요.

---

## Export 패턴

```typescript
// entities/user/index.ts - 엔티티의 public API
export { getMe, getUserProfile } from "./user.api";
export { useMeQuery, useUserProfileQuery } from "./user.query";
export type { User, UserProfile } from "./user.type";

// features/auth/index.ts - 피처의 public API
export type { LoginRequest, LoginResponse } from "./auth.api";
export { login } from "./auth.api";
export { useLoginMutation, useLogoutMutation } from "./auth.mutation";
export { default as LoginForm } from "./LoginForm";
```

---

## 사용 예시

```typescript
// ✅ 조회 훅은 entities에서 import
import { useMeQuery, useUserProfileQuery } from "@/entities/user";
import { usePostsQuery } from "@/entities/post";

// ✅ 변경 훅은 features에서 import
import { useLoginMutation, useLogoutMutation } from "@/features/auth";
import { useCreatePostMutation } from "@/features/create-post";

// ✅ 범용 훅은 shared에서 import
import { useDebounce, useInfiniteScroll } from "@/shared/hooks";
```

```tsx
// ✅ 페이지에서 조회 + 변경을 함께 사용 (훅 사용 → 클라이언트 컴포넌트)
"use client";

import { useMeQuery } from "@/entities/user";
import { useLogoutMutation } from "@/features/auth";

export default function ProfilePage() {
  const { data: user } = useMeQuery();
  const { mutate: logout } = useLogoutMutation();
  // ...
}
```

---

## 안티패턴 — 흔히 하는 실수

### ❌ 조회 훅을 features에 두기

```typescript
// features/auth/auth.query.ts — useMeQuery ← 잘못됨!
```

`useMeQuery`는 "현재 사용자가 누구인가"라는 **조회**이므로 `entities/user/user.query.ts`에 속해야 합니다.

### ❌ 변경 훅을 entities에 두기

```typescript
// entities/post/post.mutation.ts — useCreatePostMutation ← 잘못됨!
```

게시글 작성은 **사용자 액션**이므로 `features/create-post` 또는 `features/post`에 속해야 합니다.

### ❌ 도메인 의존 훅을 shared에 두기

```typescript
// shared/hooks/use-current-user.ts ← 잘못됨! (User 도메인에 의존)
```

`shared`는 어떤 비즈니스 도메인도 모르는 순수 공통 코드만 두어야 합니다.

### ❌ 근거 없이 훅 내부를 useMemo/useCallback로 도배하기

```typescript
// shared/hooks/use-toggle.ts — 모든 반환값을 무조건 래핑
const toggle = useCallback(() => setOn((prev) => !prev), []);
const state = useMemo(() => ({ on, toggle }), [on, toggle]);
```

수동 메모이제이션은 참조 동일성이 실제로 필요한 곳(의존성 배열 안정화, 외부 라이브러리
참조 동일성 요구, 측정된 리렌더 비용)에만 사용하고, 필요 이유를 알 수 있게 작성하세요.

---

**관련 문서**:

- [폴더 구조](./폴더-구조.md)
- [레이어 의존성](./레이어-의존성.md)
- [TanStack Query 네이밍](../03-naming-conventions/TanStack-Query-네이밍.md)
- [복사용 템플릿](../01-onboarding/복사용-템플릿.md)

**최종 업데이트**: 2026년 8월 21일
