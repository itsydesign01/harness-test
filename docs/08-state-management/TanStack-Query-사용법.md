# TanStack Query 사용법

📍 **위치**: [홈](../00-README.md) > [상태 관리](../08-state-management/) > TanStack Query 사용법

---

## 📋 목차

1. [🎯 개요](#-개요)
2. [📚 axios 기반 API 레이어](#-axios-기반-api-레이어)
3. [📚 기본 사용법](#-기본-사용법)
4. [🔍 서버 컴포넌트와의 역할 분담](#-서버-컴포넌트와의-역할-분담)
5. [🔍 Query Key 네이밍 규칙](#-query-key-네이밍-규칙)
6. [🔍 훅 네이밍 규칙](#-훅-네이밍-규칙)
7. [📚 파일 구조](#-파일-구조)
8. [💡 실전 예시](#-실전-예시)
9. [💡 Zustand vs TanStack Query 선택 기준](#-zustand-vs-tanstack-query-선택-기준)
10. [💡 QueryClient 설정](#-queryclient-설정)
11. [📌 주의사항](#-주의사항)

---

## 🎯 개요

TanStack Query(`@tanstack/react-query ^5`)는 서버 상태 관리를 위한 라이브러리입니다. API 데이터 페칭, 캐싱, 동기화를 자동으로 처리합니다. HTTP 클라이언트는 `src/shared/lib/axios.ts`의 **`axiosInstance`(axios)** 를 사용합니다.

---

## 📚 axios 기반 API 레이어

API 함수는 조회(GET)는 `entities/[도메인]/[도메인].api.ts`, 변경(POST/PUT/DELETE)은 `features/[도메인]/[도메인].api.ts`에 정의합니다. 이 함수들은 `axiosInstance`를 쓰므로 **브라우저 전용**입니다 — Query 훅의 `queryFn`/`mutationFn`에서만 호출하세요.

```typescript
// entities/post/post.api.ts
import { axiosInstance } from "@/shared/lib/axios";
import type { ApiResponse } from "@/shared/types/common.type";

import type { Post, PostFilter } from "./post.type";

export const getPosts = async (filter?: PostFilter): Promise<Post[]> => {
  const { data } = await axiosInstance.get<ApiResponse<Post[]>>("/posts", { params: filter });
  return data.data;
};

// features/post/post.api.ts
export const deletePost = async (postId: string): Promise<void> => {
  await axiosInstance.delete(`/posts/${postId}`);
};
```

baseURL·Bearer 헤더 첨부·401 토큰 갱신은 `axiosInstance` 인터셉터가 처리하므로, API 함수는 경로·파라미터·타입만 다룹니다.

> ⚠️ **`axiosInstance`를 서버 컴포넌트에서 호출하지 마세요.** `API_BASE_URL`이 상대 경로(`/api/v1`)일 수 있어 서버에서는 URL 파싱부터 실패하고, 토큰도 `document.cookie`에서만 읽으므로 Authorization 헤더가 비어 401이 됩니다 ([axios.ts](../../src/shared/lib/axios.ts) 상단 주석 참고). 서버에서 데이터를 가져와야 하면 아래 [서버 컴포넌트와의 역할 분담](#-서버-컴포넌트와의-역할-분담)의 `serverFetch`를 쓰세요.

---

## 📚 기본 사용법

### useQuery - 데이터 조회

```tsx
import { useQuery } from "@tanstack/react-query";
import { getPosts } from "@/entities/post";

const usePostsQuery = () => {
  return useQuery({
    queryKey: ["posts"],
    queryFn: () => getPosts(),
  });
};

// 사용
const { data, isLoading, error } = usePostsQuery();
```

### useMutation - 데이터 변경

```tsx
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deletePost } from "@/features/post";

const useDeletePostMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deletePost,
    onSuccess: () => {
      // 성공 시 posts 쿼리 무효화
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
  });
};

// 사용
const { mutate, isPending } = useDeletePostMutation();
mutate("post-id-123");
```

---

## 🔍 서버 컴포넌트와의 역할 분담

| 데이터 성격                                       | 페칭 방법                                | 위치          |
| ------------------------------------------------- | ---------------------------------------- | ------------- |
| 첫 화면에 그대로 뿌리는 데이터                    | `serverFetch` (server-only 모듈)         | 서버 컴포넌트 |
| 인터랙션이 필요한 데이터 (refetch, 무한스크롤 등) | TanStack Query 훅 (`axiosInstance` 사용) | 클라이언트    |
| 데이터 변경 (생성/수정/삭제)                      | `useMutation` + 캐시 무효화              | 클라이언트    |

서버 컴포넌트에서는 `entities`/`features`의 API 함수를 재사용할 수 없습니다. 그 함수들이 쓰는
`axiosInstance`가 브라우저 전용이기 때문입니다. 서버 쪽 정본은
[server-fetch.ts](../../src/shared/lib/server-fetch.ts)의 **`serverFetch`** 입니다 — 절대 URL 확정과
`await cookies()` 토큰 부착, `ApiResponse<T>` 봉투 해제를 한 번에 처리합니다.

```tsx
// app/posts/[id]/page.tsx — ✅ 서버 컴포넌트 (params는 await 필수)
import { notFound, redirect } from "next/navigation";

import { ROUTES } from "@/shared/constants";
import { serverFetch, ServerFetchError } from "@/shared/lib/server-fetch";

import type { Post } from "@/entities/post";

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  try {
    // 사용자별 응답은 캐시하지 않는다 — 캐시 키에 토큰이 들어가지 않아 남의 데이터가 섞인다.
    // 로그인과 무관한 공개 데이터라면 { next: { revalidate: 60 } }으로 바꾼다.
    const post = await serverFetch<Post>(`/posts/${encodeURIComponent(id)}`, { cache: "no-store" });
    return <PostDetail post={post} />;
  } catch (error) {
    // 상태 코드로 분기해야 할 때만 잡는다. 나머지는 그대로 던져 error.tsx가 받게 한다.
    if (error instanceof ServerFetchError) {
      // serverFetch에는 401 자동 갱신이 없다. proxy는 쿠키 "부재"만 진입 시점에 막으므로
      // 만료된 토큰은 여기서 401로 표면화된다 — 호출부가 로그인으로 보낸다.
      if (error.statusCode === 401) redirect(ROUTES.AUTH.LOGIN);
      if (error.statusCode === 404) notFound();
    }
    throw error;
  }
}
```

> ⚠️ `serverFetch`는 `server-only`를 import하므로 클라이언트 컴포넌트가 끌어오면 **빌드가 깨집니다**(의도된 가드).
> `@/shared/lib` 배럴에서도 의도적으로 빠져 있으니 `@/shared/lib/server-fetch`로 직접 import하세요.

```tsx
// ❌ RSC에서 API 함수 직접 await — axiosInstance는 브라우저 전용이라 500으로 죽습니다
const post = await getPost(id);

// ❌ RSC에서 TanStack Query 훅 호출 — 훅은 클라이언트 컴포넌트 전용
```

이 경로의 전제와 한계를 확인하세요.

- **베이스 URL은 `getServerApiBaseUrl()`이 확정합니다** — `API_INTERNAL_BASE_URL` → 절대 URL인 `NEXT_PUBLIC_API_BASE_URL` → `NEXT_PUBLIC_SITE_URL`에 상대 경로를 붙이는 순서로 폴백하므로, 직접 `fetch`를 쓸 때처럼 "절대 URL이어야만 동작"하는 제약은 없습니다 ([server-env.ts](../../src/shared/config/server-env.ts)).
- **401 자동 갱신이 없습니다.** 서버에는 쿠키를 다시 굽거나 하드 내비게이션할 방법이 없어서, 인증 리다이렉트는 [proxy.ts](../../src/proxy.ts)가 요청 진입 시점에 처리합니다.
- `NEXT_PUBLIC_API_PROXY_TARGET` 리라이트는 브라우저에서 들어온 요청에만 적용됩니다. 서버 페칭은 API 오리진(또는 `API_INTERNAL_BASE_URL`)을 직접 가리킵니다.

---

## 🔍 Query Key 네이밍 규칙

```typescript
// ✅ 권장 패턴
queryKey: ["posts"]; // 목록
queryKey: ["posts", postId]; // 단일 항목
queryKey: ["posts", { status: "published" }]; // 필터링된 목록
queryKey: ["users", userId, "posts"]; // 관계형 데이터

// ❌ 피해야 할 패턴
queryKey: ["getPostsData"]; // 동사 사용 지양
queryKey: ["post-list"]; // kebab-case 지양
```

> 💡 실제 코드에서는 키를 인라인으로 쓰지 말고 `QUERY_KEYS` 상수(`shared/constants/query-keys.constant.ts`)에 도메인 네임스페이스로 정의해 사용하세요 — [TanStack Query 네이밍](../03-naming-conventions/TanStack-Query-네이밍.md) 참고.

---

## 🔍 훅 네이밍 규칙

| 타입        | 네이밍 패턴                    | 예시                                            |
| ----------- | ------------------------------ | ----------------------------------------------- |
| Query 훅    | `use + 대상 + Query`           | `usePostsQuery`, `useUserProfileQuery`          |
| Mutation 훅 | `use + 동작 + 대상 + Mutation` | `useDeletePostMutation`, `useSaveTermsMutation` |

---

## 📚 파일 구조 (flat 슬라이스)

```
entities/
└── post/
    ├── post.api.ts          # 조회 API 함수
    ├── post.query.ts        # useQuery 훅 모음 ("use client")
    ├── post.type.ts
    └── index.ts

features/
└── post/
    ├── post.api.ts          # 변경 API 함수
    ├── post.mutation.ts     # useMutation 훅 모음 ("use client")
    └── index.ts
```

---

## 💡 실전 예시

### Query 훅

````typescript
// entities/post/post.query.ts
"use client";

import { useQuery } from "@tanstack/react-query";

import { getPosts } from "./post.api";
import type { PostFilter } from "./post.type";

/**
 * 게시글 목록을 조회하는 Query 훅
 *
 * @param filter - 필터 옵션 (선택)
 * @returns 게시글 목록과 로딩/에러 상태
 *
 * @example
 * ```tsx
 * const { data: posts, isLoading } = usePostsQuery({ status: "published" });
 * ```
 */
export const usePostsQuery = (filter?: PostFilter) => {
  return useQuery({
    queryKey: ["posts", filter],
    queryFn: () => getPosts(filter),
  });
};
````

### Mutation 훅

토스트는 `@itandsy/design-system`의 명령형 `toast`를 사용합니다 (`<Toaster />`는 `src/app/providers/Providers.tsx`에 1회 마운트되어 있음).

````typescript
// features/post/post.mutation.ts
"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@itandsy/design-system";

import { deletePost } from "./post.api";

/**
 * 게시글을 삭제하는 Mutation 훅
 *
 * @returns mutate 함수와 로딩/에러 상태
 *
 * @example
 * ```tsx
 * const { mutate: removePost, isPending } = useDeletePostMutation();
 * removePost("post-id-123");
 * ```
 */
export const useDeletePostMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deletePost,
    onSuccess: () => {
      // 캐시 무효화
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      toast({ label: "게시글이 삭제되었습니다" });
    },
    onError: (error) => {
      toast({ label: "삭제에 실패했습니다" });
      console.error("Delete post error:", error);
    },
  });
};
````

---

## 💡 Zustand vs TanStack Query 선택 기준

| 상태 유형                | 사용할 도구              | 예시                            |
| ------------------------ | ------------------------ | ------------------------------- |
| **서버 상태**            | TanStack Query           | API 데이터, 사용자 정보         |
| **클라이언트 상태**      | Zustand                  | UI 상태, 폼 상태, 사이드바 열림 |
| **전역 상태 + API 연동** | Zustand + TanStack Query | 복잡한 상태 관리                |

### 서버 상태 (TanStack Query)

```typescript
// 서버에서 가져온 데이터
const { data: posts } = usePostsQuery();
const { data: user } = useUserProfileQuery();
```

### 클라이언트 상태 (Zustand)

```typescript
// 클라이언트에서만 사용하는 UI 상태
const { isOpen, toggle } = useSidebarStore();
```

---

## 💡 QueryClient 설정

QueryClient는 `src/shared/lib/query-client.tsx`(실물)에서 생성하고, `src/app/providers/Providers.tsx`의 `QueryProvider`로 배선합니다. `isServer` 분기로 서버는 요청마다 새 클라이언트(캐시 격리), 브라우저는 **싱글턴 1회만** 생성합니다.

```tsx
// src/shared/lib/query-client.tsx (발췌)
"use client";

import { isServer, QueryClient, QueryClientProvider } from "@tanstack/react-query";

const makeQueryClient = () => {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 5, // 5분
        refetchOnWindowFocus: false,
        retry: false,
      },
    },
  });
};

let browserQueryClient: QueryClient | undefined = undefined;

export const getQueryClient = () => {
  if (isServer) {
    return makeQueryClient();
  }
  if (!browserQueryClient) browserQueryClient = makeQueryClient();
  return browserQueryClient;
};

export const QueryProvider = ({ children }: { children: React.ReactNode }) => {
  return <QueryClientProvider client={getQueryClient()}>{children}</QueryClientProvider>;
};
```

| 기본값 항목            | 값              | 의미                              |
| ---------------------- | --------------- | --------------------------------- |
| `staleTime`            | `1000 * 60 * 5` | 5분 동안 fresh 취급 (재요청 억제) |
| `retry`                | `false`         | 실패 시 재시도하지 않음           |
| `refetchOnWindowFocus` | `false`         | 창 포커스 시 재요청 비활성화      |

`<Providers>`는 `src/app/layout.tsx`의 `<body>`에 마운트되어 있습니다 (Devtools 미포함 — 개발 모드에서는 `window.queryClient`로 접근 가능).

---

## 📌 주의사항

| 항목                  | 설명                                                           |
| --------------------- | -------------------------------------------------------------- |
| `'use client'` 필수   | TanStack Query 훅을 사용하는 컴포넌트 (RSC에서 호출 금지)      |
| `axiosInstance` 범위  | 브라우저 전용 — RSC·Route Handler는 `serverFetch`(server-only) |
| QueryClient 생성 규칙 | `getQueryClient()` 사용 — 브라우저 싱글턴, 서버는 요청별       |
| Query Key 일관성      | `QUERY_KEYS` 상수 사용 — 동일 데이터는 동일 키                 |
| 캐시 무효화           | Mutation 성공 후 관련 Query 무효화                             |
| 에러 처리             | `onError` 콜백에서 사용자 피드백 제공 (`toast({ label })`)     |
| 에러는 axios가 throw  | 4xx/5xx에서 `AxiosError`로 reject — 401 갱신은 인터셉터 담당   |

---

**관련 문서**:

- [Zustand 스토어 규칙](./Zustand-스토어-규칙.md)
- [TanStack Query 네이밍](../03-naming-conventions/TanStack-Query-네이밍.md)
- [Providers 설정](../07-nextjs-specific/Providers-설정.md)

**최종 업데이트**: 2026년 8월 25일
