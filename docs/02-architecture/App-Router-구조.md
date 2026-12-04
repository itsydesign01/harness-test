# App Router 레이아웃 구조

📍 **위치**: [홈](../00-README.md) > [아키텍처](../02-architecture/) > App Router 구조

> 📌 **Note**: 이 문서의 라우트 예시는 참고용입니다.
> 실제 프로젝트에 맞춰 경로와 페이지 구조를 수정하세요.

---

## 📋 목차

1. [전역 루트 레이아웃 (app/layout.tsx)](#1-전역-루트-레이아웃-applayouttsx)
2. [조건부 레이아웃 - 경로에 따라 Header/Footer 표시](#2-조건부-레이아웃---경로에-따라-headerfooter-표시)
3. [특수 페이지 예시 (인증 페이지)](#3-특수-페이지-예시-인증-페이지)
4. [일반 페이지 예시](#4-일반-페이지-예시)
5. [에러 및 로딩 페이지](#5-에러-및-로딩-페이지)

---

## 1. 전역 루트 레이아웃 (app/layout.tsx)

실물 파일(`src/app/layout.tsx`) 기준입니다. Pretendard를 `next/font/local`로 연결해
레이아웃 시프트(CLS)를 0으로 만들고, `<head>`의 `<ThemeScript />`가 hydration 전에
저장된 모드를 `data-theme`으로 심어 다크모드 FOUC를 방지합니다.

```tsx
// src/app/layout.tsx
import { ThemeScript } from "@itandsy/design-system";
import type { Metadata } from "next";

import { customThemeTokens, env, THEME_STORAGE_KEY } from "@/shared/config";
import { APP_DESCRIPTION, APP_NAME } from "@/shared/constants";

import { pretendard } from "@/app/fonts";
import { Providers } from "@/app/providers/Providers";

import "@/app/globals.css";

/** 정본 사이트 URL (basePath 포함) — canonical·OG·sitemap이 같은 값을 쓴다. */
const SITE_URL = `${env.NEXT_PUBLIC_SITE_URL}${env.NEXT_PUBLIC_BASE_PATH}`;

export const metadata: Metadata = {
  // metadataBase가 없으면 OG 이미지·canonical의 상대 경로가 절대 URL로 확장되지 않는다.
  metadataBase: new URL(SITE_URL),
  title: {
    default: APP_NAME,
    // 하위 페이지가 title에 문자열만 주면 "페이지명 | My App"으로 완성된다.
    template: `%s | ${APP_NAME}`,
  },
  description: APP_DESCRIPTION,
  applicationName: APP_NAME,
  alternates: { canonical: SITE_URL },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: APP_NAME,
    title: APP_NAME,
    description: APP_DESCRIPTION,
    url: SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: APP_NAME,
    description: APP_DESCRIPTION,
  },
  robots: { index: true, follow: true },
  icons: { icon: "/favicon.ico" },
};

// 커스텀 브랜드 토큰(primary 등)을 서버 렌더 <html>에 인라인 CSS 변수로 미리 주입한다.
// ThemeProvider는 이 값을 하이드레이션 후 useEffect로 넣는데, 그 시차 동안 첫 페인트에
// DS 기본색이 잠깐 보이는 FOUC이 생긴다. SSR 시점에 동일한 변수를 심어 깜빡임을 제거한다.
// (DS의 ThemeProvider가 colors 토큰을 `--color-<key>`로 변환하는 규칙과 동일)
const brandVars = Object.fromEntries(
  Object.entries(customThemeTokens.colors).map(([key, value]) => [`--color-${key}`, value])
) as React.CSSProperties;

const RootLayout = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  return (
    <html lang="ko" className={pretendard.variable} style={brandVars} suppressHydrationWarning>
      <head>
        {/* FOUC(테마 깜빡임) 방지 — 하이드레이션 전에 data-theme을 설정한다.
            storageKey는 ThemeProvider와 같은 값이어야 한다.
            베이스 토큰 CSS 변수는 globals.css가 layer(itandsy)로 격리해 import한 @itandsy/design-system/styles.css가 전량 출력한다. */}
        <ThemeScript storageKey={THEME_STORAGE_KEY} />
      </head>
      <body>
        <Providers>
          <main>{children}</main>
        </Providers>
      </body>
    </html>
  );
};

export default RootLayout;
```

**참고**:

- `APP_NAME`·`APP_DESCRIPTION`의 정본은 `src/shared/constants/app.constant.ts`입니다 —
  layout 메타데이터와 OG 이미지(`src/app/opengraph-image.tsx`)가 같은 값을 읽습니다.
- `Providers`의 실물은 `src/app/providers/Providers.tsx`입니다 (QueryProvider + ThemeProvider +
  Toaster). 자세한 내용은 [Providers 설정](../07-nextjs-specific/Providers-설정.md) 참고.
- `bg-background-normal-normal`, `text-label-normal` 같은 디자인 시스템 시맨틱 토큰 유틸은
  `dark:` variant 없이도 `:root[data-theme]` 캐스케이드로 라이트/다크가 자동 전환됩니다.

---

## 2. 조건부 레이아웃 - 경로에 따라 Header/Footer 표시

### app/layout.tsx

폰트/메타데이터/ThemeScript는 1번과 동일하고, `Providers` 안쪽에 `ConditionalLayout`만 추가합니다.

```tsx
// app/layout.tsx (body 부분만 발췌)
import ConditionalLayout from "@/layouts/ConditionalLayout";

// ...1번과 동일...

<body className="flex min-h-full flex-col bg-background-normal-normal text-label-normal">
  <Providers>
    <ConditionalLayout>{children}</ConditionalLayout>
  </Providers>
</body>;
```

> ⚠️ `<Toaster />`는 실물 `Providers`(`src/app/providers/Providers.tsx`) 내부에서 이미 1회
> 마운트됩니다. layout에서 다시 마운트하면 토스트가 이중으로 뜨므로 추가하지 않습니다.

### layouts/ConditionalLayout.tsx

```tsx
// layouts/ConditionalLayout.tsx
"use client";

import { usePathname } from "next/navigation";

import { ROUTES } from "@/shared/constants";
import type { ConditionalLayoutProps } from "@/layouts/ConditionalLayout.type";
import Header from "@/layouts/Header";
import Footer from "@/layouts/Footer";

const AUTH_PREFIXES = [ROUTES.AUTH.LOGIN, ROUTES.AUTH.SIGNUP, ROUTES.AUTH.CALLBACK];

/**
 * 경로에 따라 Header와 Footer를 조건부로 렌더링하는 레이아웃 컴포넌트
 * 인증 페이지(/login, /signup, /auth)에서는 Header와 Footer를 숨깁니다.
 */
export default function ConditionalLayout({ children }: ConditionalLayoutProps) {
  const pathname = usePathname();
  const isAuthPage = AUTH_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  return (
    <div className="flex min-h-screen flex-col">
      {/* 인증 페이지가 아닐 때만 Header 렌더링 */}
      {!isAuthPage && <Header />}
      <main className="flex-1 overflow-x-hidden">{children}</main>
      {/* 인증 페이지가 아닐 때만 Footer 렌더링 */}
      {!isAuthPage && <Footer />}
    </div>
  );
}
```

> 💡 로그인 여부에 따른 **서버 사이드 리다이렉트**(인증 게이트)는 레이아웃이 아니라
> `src/proxy.ts`(구 middleware.ts)에서 처리합니다. [프록시](../07-nextjs-specific/프록시.md) 참고.

---

## 3. 특수 페이지 예시 (인증 페이지)

실물 파일(`src/app/(auth)/login/page.tsx`) 기준입니다. `LoginForm`은 features 배럴
(`@/features/auth`)에서 가져오고, 내부에서 `useSearchParams`를 사용하므로 `<Suspense>`로 감쌉니다.

```tsx
// src/app/(auth)/login/page.tsx
import { Suspense } from "react";

import type { Metadata } from "next";

import { env } from "@/shared/config";
import { ROUTES } from "@/shared/constants";

import { LoginForm } from "@/features/auth";

// page.tsx는 default export만 허용하는 lint 규칙과 Next의 metadata named export 규약을
// 함께 만족시키기 위해 선언과 export를 분리한다.
const metadata: Metadata = {
  title: "로그인",
  description: "이메일과 비밀번호로 로그인합니다.",
  // alternates를 재정의하지 않으면 루트 layout의 canonical(사이트 홈)을 통째로 상속한다 —
  // 하위 페이지는 자기 경로의 canonical을 반드시 선언한다.
  alternates: {
    canonical: `${env.NEXT_PUBLIC_SITE_URL}${env.NEXT_PUBLIC_BASE_PATH}${ROUTES.AUTH.LOGIN}`,
  },
};

export { metadata };

/**
 * 로그인 페이지 예제
 *
 * (auth) 그룹에는 레이아웃이 없으므로 Header, Footer가 표시되지 않습니다.
 * LoginForm이 useSearchParams를 사용하므로 <Suspense>로 감싸 CSR bailout을 격리합니다.
 */
const LoginPage = () => {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
};

export default LoginPage;
```

---

## 4. 일반 페이지 예시

> 📌 **조립 원칙**: 페이지는 **entities**(표현)와 **features**(액션)를 조합해서 만듭니다.
>
> - 목록/상세 등 **읽기** UI → `entities`의 표현 컴포넌트 사용
> - 작성/수정/삭제/로그인 등 **액션** UI → `features`의 폼/버튼 사용

> 📌 **Next.js 16 — async request APIs 주의**
>
> - `params`/`searchParams`는 **Promise**입니다. 서버 컴포넌트는 `await params`,
>   클라이언트 컴포넌트는 `use(params)`로 언랩하세요.
> - `cookies()`/`headers()`도 **`await`가 필수**입니다.
> - `useQuery` 등 TanStack Query 훅을 쓰는 페이지/컴포넌트는 `"use client"`가 필요합니다.
>   서버 컴포넌트라면 entities의 fetch API 함수를 직접 호출하고
>   `next: { revalidate }` 옵션으로 캐시를 제어하세요.

### 패턴 1: 목록 페이지 (조회만)

> 📌 순수 조회 목록은 **entities의 목록 컴포넌트**로 캡슐화합니다.
> 데이터 페칭(`useItemsQuery`)과 그리드/맵핑은 entities 안에 두고, 페이지는 조합만 합니다.
> (근거: [레이어-의존성.md](./레이어-의존성.md) "entities에 둘 수 있는 목록 컴포넌트")

```tsx
// entities/item/ItemList.tsx — 슬라이스 루트에 flat 배치 (components/ 세그먼트 폴더 없음)
"use client";

import { useItemsQuery } from "./item.query"; // 같은 슬라이스 내부는 ./ 상대경로 허용
import { ItemCard } from "./ItemCard";

// 조회 훅 + 표현 컴포넌트만 사용 → entities 내부에 둘 수 있음
export function ItemList() {
  const { data: items } = useItemsQuery();

  return (
    <div className="grid grid-cols-3 gap-x-webResponsive-gutter-horizontal gap-y-webResponsive-gutter-vertical">
      {items?.map((item) => (
        <ItemCard key={item.id} item={item} />
      ))}
    </div>
  );
}
```

```tsx
// app/items/page.tsx — 훅을 직접 쓰지 않으므로 서버 컴포넌트 유지 가능
import { ItemList } from "@/entities/item";

export default function ItemsPage() {
  return (
    <div className="container mx-auto pt-webResponsive-top pb-webResponsive-bottom">
      <h1 className="mb-6 text-heading1-bold">아이템 목록</h1>
      {/* 그리드/맵핑은 ItemList 내부에 캡슐화되어 있음 */}
      <ItemList />
    </div>
  );
}
```

### 패턴 2: 목록 + 페이지 레벨 액션 (entities 목록 + features 버튼)

목록 전체에 대한 액션(상단 작성 버튼 등)은 목록과 **나란히** 배치합니다.
목록 자체는 여전히 entities 컴포넌트로 캡슐화합니다.

```tsx
// app/posts/page.tsx
import { PostList } from "@/entities/post";
import { PostCreateButton } from "@/features/create-post";

export default function PostsPage() {
  return (
    <div className="container mx-auto pt-webResponsive-top pb-webResponsive-bottom">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-heading1-bold">게시글 목록</h1>
        {/* 작성 버튼은 액션이므로 features에서 가져옴 */}
        <PostCreateButton />
      </div>
      {/* 목록 표현은 entities의 PostList에 캡슐화 (query + map) */}
      <PostList />
    </div>
  );
}
```

### 패턴 3: 목록 + 항목별 액션 (페이지에서 직접 조립)

각 항목에 features 액션(삭제 버튼 등)이 붙으면, 목록 컴포넌트가 features를 import해야 하므로
entities에 둘 수 없습니다. **이때만** 페이지에서 직접 `map`을 돌려 entities(표현)와 features(액션)를 조립합니다.

```tsx
// app/posts/page.tsx
"use client"; // useQuery 훅을 직접 사용하므로 클라이언트 컴포넌트

import { PostCard, usePostsQuery } from "@/entities/post";
import { PostDeleteButton } from "@/features/delete-post";

export default function PostsPage() {
  const { data: posts } = usePostsQuery();

  return (
    <div className="container mx-auto pt-webResponsive-top pb-webResponsive-bottom">
      <h1 className="mb-6 text-heading1-bold">게시글 목록</h1>
      <div className="space-y-4">
        {posts?.map((post) => (
          <div key={post.id} className="flex items-center justify-between">
            {/* 표현은 entities */}
            <PostCard post={post} />
            {/* 항목별 액션은 features → entities에 못 넣으므로 페이지에서 조립 */}
            <PostDeleteButton postId={post.id} />
          </div>
        ))}
      </div>
    </div>
  );
}
```

> ⚠️ 페이지에서 직접 `map`을 돌리는 게 정당한 경우는 **이 패턴(항목별 features 액션)뿐**입니다.
> 액션이 없는 순수 목록은 패턴 1처럼 entities 목록 컴포넌트로 캡슐화하세요.

### 패턴 4: 상세 페이지 (params는 Promise)

```tsx
// app/posts/[id]/page.tsx
"use client";

import { use } from "react";

import { PostDetail, usePostQuery } from "@/entities/post";
import { PostDeleteButton } from "@/features/delete-post";
import { PostEditButton } from "@/features/edit-post";

export default function PostDetailPage({ params }: { params: Promise<{ id: string }> }) {
  // Next.js 16: params는 Promise — 클라이언트 컴포넌트는 use()로 언랩
  const { id } = use(params);
  const { data: post } = usePostQuery(id);

  return (
    <div className="container mx-auto pt-webResponsive-top pb-webResponsive-bottom">
      <PostDetail post={post} />
      <div className="mt-4 flex gap-2">
        <PostEditButton postId={id} />
        <PostDeleteButton postId={id} />
      </div>
    </div>
  );
}
```

서버 컴포넌트로 만들면 `await`로 언랩하고 `serverFetch`로 조회합니다. 이때 `entities`/`features`의
API 함수는 재사용하지 않습니다 — 그 함수들이 쓰는 `axiosInstance`는 브라우저 전용이라 서버에서
호출하면 500으로 죽습니다 (정본: [TanStack Query 사용법 § 서버 컴포넌트와의 역할 분담](../08-state-management/TanStack-Query-사용법.md#-서버-컴포넌트와의-역할-분담)).

```tsx
// app/posts/[id]/page.tsx — 서버 컴포넌트 버전 (RSC에서 직접 조회)
import { serverFetch } from "@/shared/lib/server-fetch";

import { PostDetail, type Post } from "@/entities/post";

export default async function PostDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; // Next.js 16: await 필수

  // 로그인과 무관한 공개 데이터라서 revalidate 캐시를 쓴다.
  // 사용자별 데이터라면 cache: "no-store"로 바꾼다 (토큰 부착은 serverFetch가 기본 처리).
  const post = await serverFetch<Post>(`/posts/${encodeURIComponent(id)}`, {
    withAuth: false,
    next: { revalidate: 60 },
  });

  return (
    <div className="container mx-auto pt-webResponsive-top pb-webResponsive-bottom">
      <PostDetail post={post} />
    </div>
  );
}
```

### 📌 실제 프로젝트 예시 — 인증/프로필

로그인 페이지 실물은 [3. 특수 페이지 예시](#3-특수-페이지-예시-인증-페이지)의 발췌를 참고하세요
(`@/features/auth` 배럴에서 `LoginForm`을 가져와 `<Suspense>`로 감쌉니다).

아래는 실물 배럴이 실제로 export하는 훅(`useMeQuery` — `@/entities/user`,
`useLogoutMutation` — `@/features/auth`)만으로 조회 + 액션 페이지를 조립하는 예시입니다.

```tsx
// app/profile/page.tsx - 프로필 페이지 (entities 조회 + features 액션)
"use client"; // 조회·변경 훅을 직접 사용하므로 클라이언트 컴포넌트

import { SolidPrimary } from "@itandsy/design-system";

import { useMeQuery } from "@/entities/user";
import { useLogoutMutation } from "@/features/auth";

export default function ProfilePage() {
  const { data: user } = useMeQuery();
  const { mutate: logout, isPending } = useLogoutMutation();

  return (
    <div className="container mx-auto pt-webResponsive-top pb-webResponsive-bottom">
      {/* 조회는 entities의 useMeQuery */}
      <p className="text-body1-normal-bold">{user?.name}</p>
      {/* 로그아웃 액션은 features/auth의 useLogoutMutation */}
      <SolidPrimary onClick={() => logout()} disable={isPending}>
        로그아웃
      </SolidPrimary>
    </div>
  );
}
```

---

## 5. 에러 및 로딩 페이지

### 에러 페이지

```tsx
// app/error.tsx
"use client";

import { Button } from "@itandsy/design-system";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 py-8">
      <h2 className="text-heading2-bold">에러가 발생했습니다</h2>
      <Button variant="solid" intent="primary" onClick={() => reset()}>
        다시 시도
      </Button>
    </div>
  );
}
```

### 로딩 페이지

```tsx
// app/loading.tsx
import { Skeleton } from "@itandsy/design-system";

export default function Loading() {
  return <Skeleton className="h-40 w-full" />;
}
```

### 404 페이지

```tsx
// app/not-found.tsx
export default function NotFound() {
  return (
    <div className="py-8 text-center">
      <h2 className="text-heading2-bold">페이지를 찾을 수 없습니다</h2>
    </div>
  );
}
```

---

**관련 문서**:

- [폴더 구조](./폴더-구조.md)
- [Providers 설정](../07-nextjs-specific/Providers-설정.md)
- [Server vs Client Component](../07-nextjs-specific/Server-vs-Client-Component.md)
- [프록시 (구 미들웨어)](../07-nextjs-specific/프록시.md)

**최종 업데이트**: 2026년 8월 21일
