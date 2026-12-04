# Server vs Client Component

📍 **위치**: [홈](../00-README.md) > [Next.js 특화](../07-nextjs-specific/) > Server vs Client Component

---

## 📋 목차

1. [🎯 개요](#-개요)
2. [📚 Server Component (기본값)](#-server-component-기본값)
3. [🔍 Client Component ('use client')](#-client-component-use-client)
4. [💡 'use client' 경계 최소화 전략](#-use-client-경계-최소화-전략)
5. [💡 컴포넌트 합성 패턴](#-컴포넌트-합성-패턴)
6. [💡 React 19.2에서 달라진 점](#-react-192에서-달라진-점)
7. [📌 핵심 원칙 요약](#-핵심-원칙-요약)

---

## 🎯 개요

Next.js 16에서는 Server Component가 기본값이며, Client Component는 필요할 때만 사용해야 합니다.
올바른 컴포넌트 선택은 성능, 번들 크기, SEO에 직접적인 영향을 미칩니다.

이 보일러플레이트는 **React 19.2** 기반이며 React Compiler가 켜져 있습니다(메모이제이션은
컴파일러가 자동 처리). `params`/`searchParams`/`cookies()`/`headers()`가 **비동기 API**로
바뀌었으므로 반드시 `await` 해야 합니다.

---

## 📚 Server Component (기본값)

가능한 많이 사용하세요.

### 언제 사용하는가

- 데이터 페칭만 하는 컴포넌트
- 정적 콘텐츠 표시
- SEO가 중요한 페이지
- 민감한 정보(API 키, 토큰) 처리
- 서버에만 있는 리소스 접근 (DB, 파일 시스템)

### 장점

- ✅ JavaScript 번들 크기 감소 (클라이언트로 전송 안됨)
- ✅ 초기 페이지 로드 속도 향상
- ✅ SEO 최적화 (완전한 HTML)
- ✅ 서버 리소스 직접 접근
- ✅ 민감한 정보 보호

### 예시

```tsx
// app/posts/page.tsx - Server Component (기본값)
import { PostList } from "@/entities/post";

// async 함수로 서버에서 데이터 페칭
export default async function PostsPage() {
  // 서버에서 직접 데이터 페칭 — Next.js fetch 캐시 옵션으로 재검증 주기를 지정합니다
  const posts = await fetch("https://api.example.com/posts", {
    next: { revalidate: 60 }, // 60초마다 재검증
  }).then((res) => res.json());

  return (
    <div className="mx-webResponsive-margin pt-webResponsive-top">
      <h1 className="mb-6 text-heading1-bold text-label-normal">게시글 목록</h1>
      <PostList initialData={posts} />
    </div>
  );
}
```

> 스타일은 Tailwind v4 + 디자인 시스템 토큰 유틸(`text-heading1-bold`, `text-label-normal`,
> `mx-webResponsive-margin` 등)을 사용합니다. `webResponsive-*` 토큰은 CSS 변수의 `@media`
> 재정의로 뷰포트에 따라 값이 자동으로 변하므로 `sm:`/`md:` 접두사가 필요 없습니다.

> ⚠️ 서버에서는 `entities`/`features`의 API 함수를 재사용할 수 없습니다. 그 함수들이 쓰는
> `axiosInstance`는 **브라우저 전용**이라(상대 baseURL·`document.cookie` 의존) 서버 컴포넌트에서
> `await`하면 500으로 죽습니다. 서버 쪽 정본은 `serverFetch`(`@/shared/lib/server-fetch`)이며,
> 자세한 설명은 [TanStack Query 사용법 § 서버 컴포넌트와의 역할 분담](../08-state-management/TanStack-Query-사용법.md#-서버-컴포넌트와의-역할-분담)에 있습니다.

```tsx
// app/posts/[id]/page.tsx - Server Component with generateMetadata
import { cache } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { ROUTES } from "@/shared/constants";
// server-only 모듈이라 @/shared/lib 배럴에 없다 — 직접 경로로 import한다
import { serverFetch, ServerFetchError } from "@/shared/lib/server-fetch";

import type { Post } from "@/entities/post";

type Props = {
  // ✅ Next.js 16: params는 Promise — 타입에도 Promise로 선언
  params: Promise<{ id: string }>;
};

// cache()로 감싸 generateMetadata와 페이지가 같은 요청에서 한 번만 호출되게 한다
const getPost = cache(async (id: string): Promise<Post> => {
  try {
    // 사용자별 응답은 캐시하지 않는다 — 캐시 키에 토큰이 들어가지 않아 남의 데이터가 섞인다
    return await serverFetch<Post>(`/posts/${encodeURIComponent(id)}`, { cache: "no-store" });
  } catch (error) {
    if (error instanceof ServerFetchError && error.statusCode === 404) notFound();
    // proxy.ts는 쿠키 부재만 진입 시점에 막는다 — 만료 토큰은 여기서 401로 표면화되므로 직접 처리
    if (error instanceof ServerFetchError && error.statusCode === 401) redirect(ROUTES.AUTH.LOGIN);
    throw error;
  }
});

// 동적 메타데이터 생성 (SEO 최적화)
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params; // ✅ await 필수
  const post = await getPost(id);

  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      images: [post.thumbnailUrl],
    },
  };
}

export default async function PostDetailPage({ params }: Props) {
  const { id } = await params; // ✅ await 필수
  const post = await getPost(id);

  return (
    <article>
      <h1>{post.title}</h1>
      <div>{post.content}</div>
    </article>
  );
}
```

`serverFetch`의 베이스 URL은 `getServerApiBaseUrl()`이 확정합니다 — `API_INTERNAL_BASE_URL` →
절대 URL인 `NEXT_PUBLIC_API_BASE_URL` → `NEXT_PUBLIC_SITE_URL` + 상대 경로 순서로 폴백하므로
`fetch`를 직접 쓸 때처럼 "절대 URL이어야만 동작"하는 제약은 없습니다.

빈 본문 2xx 응답(204 No Content, 빈 200 — 로그아웃 등 상태변경류 엔드포인트)에는 `serverFetch`가
`undefined`를 반환합니다 — 그런 엔드포인트는 `T`를 `void`(또는 `undefined` 유니온)로 선언하세요.

### Next.js 16 — 비동기 request API (await 필수)

`cookies()`, `headers()`, `params`, `searchParams`는 모두 Promise를 반환합니다.

```tsx
// app/dashboard/page.tsx - Server Component
import { cookies, headers } from "next/headers";
import { AUTH_COOKIE_KEYS } from "@/shared/constants";

export default async function DashboardPage() {
  // ✅ Next.js 16: await 필수 (동기 접근은 빌드 에러)
  const cookieStore = await cookies();
  const headerList = await headers();

  const token = cookieStore.get(AUTH_COOKIE_KEYS.ACCESS_TOKEN)?.value;
  const userAgent = headerList.get("user-agent");

  return <div>{/* ... */}</div>;
}
```

---

## 🔍 Client Component ('use client')

필요할 때만 사용하세요.

### 언제 사용하는가

- React 훅 사용 (useState, useEffect, useRef 등)
- 브라우저 API 접근 (localStorage, sessionStorage, window, document)
- 사용자 상호작용 처리 (onClick, onChange, onSubmit 등)
- 이벤트 리스너 등록 (addEventListener)
- TanStack Query 훅 사용 (useQuery, useMutation)
- 클라이언트 전용 Next.js 훅 (useRouter, usePathname, useSearchParams)

### 주의사항

- ❌ JavaScript가 클라이언트로 전송됨 (번들 크기 증가)
- ❌ 초기 렌더링 시 서버에서 실행 후 클라이언트에서 하이드레이션 필요
- ❌ 서버 전용 리소스 접근 불가

### 예시

실물 `src/features/auth/LoginForm.tsx`가 Client Component가 필요한 이유를 모두 보여줍니다 —
클라이언트 전용 훅(`useRouter`/`useSearchParams`), react-hook-form 훅, 제출 이벤트 핸들러,
`document.cookie` 접근(`setCookie`).

```tsx
// src/features/auth/LoginForm.tsx (실물 발췌 — 폼 로직·JSX 본문은 실물 파일 참고)
"use client";

import { useRouter, useSearchParams } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import { SolidPrimary, TextField } from "@itandsy/design-system";
import { Controller, useForm } from "react-hook-form";

import { AUTH_COOKIE_KEYS, AUTH_REDIRECT_PARAM } from "@/shared/constants/auth.constant";
import { ROUTES } from "@/shared/constants/routes.constant";
import { type LoginFormValues, loginSchema } from "@/shared/schemas";
import { useAuthStore } from "@/shared/stores/auth.store";
import { setCookie } from "@/shared/utils/cookie.util";

const LoginForm = () => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginFormValues) => {
    // ...쿠키에 토큰 저장 후 router.replace로 복귀 — 실물 파일 참고...
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      {/* Controller + TextField(negative 오류 표시) + SolidPrimary — 실물 파일 참고 */}
    </form>
  );
};

export default LoginForm;
```

> `useSearchParams`를 쓰는 컴포넌트이므로 페이지(`src/app/(auth)/login/page.tsx`)에서
> `<Suspense>`로 감싸 CSR bailout을 격리합니다. 실물 `LoginForm`은 props를 받지 않아
> 별도 Props 타입 파일이 없습니다.

---

## 💡 'use client' 경계 최소화 전략

Client Component는 컴포넌트 트리의 **리프 노드(말단)**에 배치하여 'use client' 경계를 최소화해야 합니다.

### ❌ 나쁜 예 - 전체가 Client Component

```tsx
// app/posts/page.tsx
"use client"; // ❌ 페이지 전체가 클라이언트 컴포넌트

import { useState } from "react";
import { PostList } from "@/entities/post";

export default function PostsPage() {
  const [filter, setFilter] = useState("all");

  return (
    <div>
      <h1>게시글 목록</h1>
      <button onClick={() => setFilter("published")}>게시됨</button>
      <PostList filter={filter} />
    </div>
  );
}
```

### ✅ 좋은 예 - Client Component를 최소화

```tsx
// app/posts/page.tsx - Server Component (기본값)
import { PostList } from "@/entities/post";
import { PostFilter } from "@/features/post"; // Client Component

export default function PostsPage() {
  // 서버 컴포넌트 - 정적 콘텐츠
  return (
    <div>
      <h1>게시글 목록</h1>
      {/* ✅ 상호작용이 필요한 부분만 Client Component */}
      <PostFilter />
      <PostList />
    </div>
  );
}
```

```tsx
// features/post/PostFilter.tsx - Client Component
"use client";

import { useState } from "react";

export const PostFilter = () => {
  const [filter, setFilter] = useState("all");

  return <button onClick={() => setFilter("published")}>게시됨</button>;
};
```

---

## 💡 컴포넌트 합성 패턴

Server Component는 Client Component를 자식으로 가질 수 있지만, Client Component는 Server
Component를 import할 수 없습니다. 대신 **children prop**을 사용합니다.

### ❌ 불가능 - Client Component가 Server Component import

```tsx
// ClientComponent.tsx
"use client";

import ServerComponent from "./ServerComponent"; // ❌ 에러!

export default function ClientComponent() {
  return <ServerComponent />; // ❌ ServerComponent도 Client가 됨
}
```

### ✅ 가능 - children prop 사용

```tsx
// app/layout.tsx - Server Component
import ClientLayout from "@/layouts/ClientLayout";
import ServerSidebar from "@/features/sidebar/ServerSidebar";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html>
      <body>
        {/* ✅ Server Component를 Client Component의 children으로 전달 */}
        <ClientLayout sidebar={<ServerSidebar />}>{children}</ClientLayout>
      </body>
    </html>
  );
}
```

```tsx
// layouts/ClientLayout.tsx - Client Component
"use client";

import { useState } from "react";

type ClientLayoutProps = {
  children: React.ReactNode;
  sidebar: React.ReactNode;
};

export default function ClientLayout({ children, sidebar }: ClientLayoutProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div>
      <button onClick={() => setIsOpen(!isOpen)}>토글</button>
      {isOpen && sidebar}
      <main>{children}</main>
    </div>
  );
}
```

---

## 💡 React 19.2에서 달라진 점

### forwardRef 불필요 — ref는 일반 prop

```tsx
// ❌ React 18 방식 — forwardRef 사용하지 마세요
const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>((props, ref) => {
  return <input ref={ref} {...props} />;
});

// ✅ React 19 방식 — ref를 일반 prop으로 받습니다
type SearchInputProps = React.ComponentProps<"input">;

const SearchInput = ({ ref, ...props }: SearchInputProps) => {
  return <input ref={ref} {...props} />;
};
```

### 메모이제이션 — 필요한 곳에만

React Compiler가 켜져 있으므로 `useMemo`/`useCallback`/`React.memo`를 손으로 넣지 않습니다.
컴파일러는 클라이언트 컴포넌트를 최적화하므로, `"use client"` 경계를 좁게 유지하는 것이 여전히
가장 큰 성능 레버입니다. 자세한 내용은 [렌더링 최적화](./렌더링-최적화.md)를 참고하세요.

---

## 📌 핵심 원칙 요약

| 원칙                             | 설명                                                      |
| -------------------------------- | --------------------------------------------------------- |
| **기본은 Server Component**      | 'use client'가 없으면 서버 컴포넌트                       |
| **필요할 때만 Client Component** | 상호작용, 브라우저 API, React 훅이 필요할 때              |
| **'use client' 경계 최소화**     | 트리의 리프 노드에 배치                                   |
| **데이터 페칭은 서버에서**       | 더 빠르고 안전함 (`serverFetch` + `next: { revalidate }`) |
| **RSC에서 axios 금지**           | `axiosInstance`는 브라우저 전용 — 서버는 `serverFetch`    |
| **children prop 활용**           | Server Component를 Client Component에 전달할 때           |
| **request API는 await**          | `params`/`searchParams`/`cookies()`/`headers()`는 비동기  |
| **메모이제이션은 컴파일러가**    | React Compiler가 처리 (forwardRef도 불필요)               |

---

**관련 문서**:

- [렌더링 최적화](./렌더링-최적화.md)
- [컴포넌트 구조](../06-code-style/컴포넌트-구조.md)
- [TanStack Query 사용법](../08-state-management/TanStack-Query-사용법.md) — 서버/클라이언트 페칭 역할 분담 정본

**최종 업데이트**: 2026년 7월 16일
