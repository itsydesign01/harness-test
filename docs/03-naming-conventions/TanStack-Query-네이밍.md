# TanStack Query 네이밍 규칙

📍 **위치**: [홈](../00-README.md) > [네이밍 규칙](../03-naming-conventions/) > TanStack Query 네이밍

---

## 📋 목차

- [Query/Mutation 훅 네이밍](#-querymutation-훅-네이밍)
- [Query Keys](#-query-keys)
- [서버/클라이언트 경계](#-서버클라이언트-경계)
- [폴더 구조](#-폴더-구조)
- [네이밍 패턴 요약](#-네이밍-패턴-요약)

---

## 🎯 Query/Mutation 훅 네이밍

패턴: `use + 엔티티 + 조건 + Query/Mutation`

### Query 훅 (조회) — entities의 `<도메인>.query.ts`

```typescript
// entities/user/user.query.ts
export const useMeQuery = () => { ... }
export const useUserProfileQuery = (id: string) => { ... }

// entities/post/post.query.ts
export const usePostsQuery = (params: GetPostsRequest) => { ... }
export const usePostQuery = (id: string) => { ... }

// entities/chat-session/chat-session.query.ts
export const useChatSessionsQuery = () => { ... }
export const useChatSessionQuery = (id: string) => { ... }
```

### Mutation 훅 (변경) — features의 `<도메인>.mutation.ts`

```typescript
// features/auth/auth.mutation.ts
export const useLoginMutation = () => { ... }
export const useLogoutMutation = () => { ... }
export const useWithdrawMutation = () => { ... }

// features/chat/chat.mutation.ts
export const useDeleteChatSessionMutation = () => { ... }
export const useSendChatMessageMutation = () => { ... }

// features/post/post.mutation.ts
export const useCreatePostMutation = () => { ... }
export const useUpdatePostMutation = () => { ... }
export const useDeletePostMutation = () => { ... }
```

---

## 🔍 Query Keys

> ⚠️ **중요**: 모든 Query Keys는 `shared/constants/query-keys.constant.ts`에 통합 관리

### Query Keys 구조

실물은 단일 `QUERY_KEYS` 객체에 도메인별 네임스페이스(UPPER_SNAKE_CASE)로 관리합니다.

```typescript
// shared/constants/query-keys.constant.ts (실물 발췌)

export const QUERY_KEYS = {
  AUTH: {
    all: ["auth"] as const,
    me: () => [...QUERY_KEYS.AUTH.all, "me"] as const,
  },

  USERS: {
    all: ["users"] as const,
    detail: (userId: string) => [...QUERY_KEYS.USERS.all, "detail", userId] as const,
    settings: () => [...QUERY_KEYS.USERS.all, "settings"] as const,
  },

  // 프로젝트에 맞게 확장 — 예: POSTS
  // POSTS: {
  //   all: ["posts"] as const,
  //   list: (filter?: Record<string, unknown>) => [...QUERY_KEYS.POSTS.all, "list", filter] as const,
  //   detail: (postId: string) => [...QUERY_KEYS.POSTS.all, "detail", postId] as const,
  // },
} as const;
```

### Query Keys 사용 예시

```typescript
// entities/user/user.query.ts
"use client";

import { useQuery } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/shared/constants/query-keys.constant";

import { getMe, getUserProfile } from "./user.api";

export const useMeQuery = () => {
  return useQuery({
    queryKey: QUERY_KEYS.AUTH.me(),
    queryFn: getMe,
  });
};

export const useUserProfileQuery = (userId: string) => {
  return useQuery({
    queryKey: QUERY_KEYS.USERS.detail(userId),
    queryFn: () => getUserProfile(userId),
    enabled: !!userId,
  });
};
```

---

## 📚 서버/클라이언트 경계

App Router에서 Query/Mutation 훅은 **클라이언트 전용**입니다. 어디서 무엇을 쓸지 기준은 아래와 같습니다.

| 상황                               | 사용                                  |
| ---------------------------------- | ------------------------------------- |
| 서버 컴포넌트에서 초기 데이터 조회 | `serverFetch` (axios 기반 API 함수 X) |
| 클라이언트에서 조회/갱신/폴링      | `use + 엔티티 + Query` 훅             |
| 클라이언트에서 생성/수정/삭제      | `use + 동작 + 엔티티 + Mutation` 훅   |

- 훅 파일(`<도메인>.query.ts` / `<도메인>.mutation.ts`) 상단에 `"use client"`를 선언하세요. 서버 컴포넌트에서 실수로 import하면 빌드 단계에서 바로 드러납니다.
- `QueryClientProvider`는 실물 `src/app/providers/Providers.tsx` → `src/shared/lib/query-client.tsx`(`QueryProvider`)에 이미 구성되어 있습니다 — `isServer` 분기로 브라우저에서는 클라이언트를 1회만 생성하고, 기본값은 `staleTime` 5분 · `refetchOnWindowFocus: false` · `retry: false`입니다 (Devtools 미포함). 별도 Provider를 다시 만들지 마세요.
- React Compiler가 켜져 있으므로 반환값을 `useCallback`/`useMemo`로 감싸지 않습니다 — 참조 안정성은 컴파일러가 처리합니다.

```tsx
// ✅ 서버 컴포넌트 — 훅도, axios 기반 API 함수도 쓰지 않고 serverFetch로 조회
// app/posts/page.tsx
import { serverFetch } from "@/shared/lib/server-fetch";

import type { Post } from "@/entities/post";

const PostsPage = async () => {
  // 토큰 부착·절대 URL 확정·ApiResponse 봉투 해제를 serverFetch가 처리한다
  const posts = await serverFetch<Post[]>("/posts?page=1", { cache: "no-store" });

  return <PostList initialPosts={posts} />;
};

export default PostsPage;
```

```tsx
// ❌ 서버 컴포넌트에서 Query 훅 호출 — 동작하지 않음
const PostsPage = async () => {
  const { data } = usePostsQuery(1); // 훅은 클라이언트 전용
};

// ❌ 서버 컴포넌트에서 API 함수 직접 await — axiosInstance는 브라우저 전용이라 500으로 죽음
const PostsPage = async () => {
  const posts = await getPosts({ page: 1 });
};
```

> `entities`/`features`의 API 함수는 `axiosInstance`(브라우저 전용)를 쓰므로 서버에서 재사용할 수 없습니다. 서버 페칭 패턴의 전제와 주의점은 [TanStack Query 사용법 § 서버 컴포넌트와의 역할 분담](../08-state-management/TanStack-Query-사용법.md#-서버-컴포넌트와의-역할-분담)에 정리되어 있습니다.

---

## 📌 파일 구조 (flat 슬라이스)

슬라이스에 `hooks/` 세그먼트 폴더를 만들지 않습니다. query/mutation 훅은 도메인 파일 하나에 모읍니다.

```
entities/[도메인]/
├── [도메인].api.ts                  # 조회 API 함수
├── [도메인].query.ts                # useQuery 훅 모음 ("use client")
├── [도메인].type.ts
└── index.ts                         # public API (barrel)

features/[도메인]/
├── [도메인].mutation.ts             # useMutation 훅 모음 ("use client")
└── index.ts
```

---

## 💡 네이밍 패턴 요약

### Query 훅 (조회)

| 용도             | 패턴                         | 예시            |
| ---------------- | ---------------------------- | --------------- |
| 목록 조회        | `use + 엔티티(복수) + Query` | `usePostsQuery` |
| 단일 조회        | `use + 엔티티(단수) + Query` | `usePostQuery`  |
| 현재 사용자/세션 | `use + Me/Current… + Query`  | `useMeQuery`    |

### Mutation 훅 (변경)

| 용도 | 패턴                               | 예시                            |
| ---- | ---------------------------------- | ------------------------------- |
| 생성 | `use + Create + 엔티티 + Mutation` | `useCreatePostMutation`         |
| 수정 | `use + Update + 엔티티 + Mutation` | `useUpdatePostMutation`         |
| 삭제 | `use + Delete + 엔티티 + Mutation` | `useDeletePostMutation`         |
| 저장 | `use + Save + 엔티티 + Mutation`   | `useSaveTermsAgreementMutation` |
| 전송 | `use + Send + 엔티티 + Mutation`   | `useSendChatMessageMutation`    |

---

**관련 문서**:

- [API 네이밍](./API-네이밍.md)
- [Hooks 폴더 구조](../02-architecture/Hooks-폴더-구조.md)
- [복사용 템플릿](../01-onboarding/복사용-템플릿.md)
- [Providers 설정](../07-nextjs-specific/Providers-설정.md)

**최종 업데이트**: 2026년 7월 16일
