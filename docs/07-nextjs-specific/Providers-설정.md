# Providers 설정

📍 **위치**: [홈](../00-README.md) > [Next.js 특화](../07-nextjs-specific/) > Providers 설정

---

## 📋 목차

1. [🎯 개요](#-개요)
2. [📚 Providers.tsx](#-providerstsx)
3. [🔍 layout.tsx에서 사용](#-layouttsx에서-사용)
4. [💡 설계 포인트](#-설계-포인트)
5. [📌 새 Provider 추가 시](#-새-provider-추가-시)

---

## 🎯 개요

전역 Provider는 `src/app/providers/Providers.tsx` 한 곳에서 관리합니다. QueryClient 생성과
`QueryProvider`는 `src/shared/lib/query-client.tsx`에 분리되어 있고, 이 보일러플레이트는
**TanStack Query v5 + @itandsy/design-system ThemeProvider + Toaster** 조합을 기본 제공하며,
루트 레이아웃(`src/app/layout.tsx`)에서 감쌉니다.

- ✅ Provider는 Client Component (`"use client"`) — 루트 레이아웃 자체는 Server Component 유지
- ❌ 루트 `layout.tsx`에 `"use client"`를 붙이지 마세요 (전체 트리가 클라이언트화됨)

---

## 📚 Providers.tsx

실물: `src/app/providers/Providers.tsx`

```tsx
// src/app/providers/Providers.tsx
"use client";

import { type ReactNode, useEffect } from "react";

import { ThemeProvider, Toaster } from "@itandsy/design-system";

import { customThemeTokens, THEME_STORAGE_KEY } from "@/shared/config/theme";
import { QueryProvider } from "@/shared/lib";
import { useAuthStore } from "@/shared/stores";

import { MswProvider } from "@/mocks";

interface ProvidersProps {
  children: ReactNode;
}

export const Providers = ({ children }: ProvidersProps) => {
  // auth 스토어는 skipHydration이라 마운트 후 수동으로 복원한다 (SSR mismatch 방지)
  useEffect(() => {
    useAuthStore.persist.rehydrate();
  }, []);

  return (
    // MswProvider가 가장 바깥이다 — 목킹이 켜진 개발 환경에서 QueryProvider가 첫 요청을
    // 보내기 전에 워커가 준비돼야 그 요청도 가로채진다. 꺼져 있으면 그대로 통과한다.
    <MswProvider>
      <QueryProvider>
        <ThemeProvider customTokens={customThemeTokens} storageKey={THEME_STORAGE_KEY}>
          {children}
          {/* 토스트 컨테이너 — 앱 루트에 1회만 마운트한다. */}
          <Toaster />
        </ThemeProvider>
      </QueryProvider>
    </MswProvider>
  );
};
```

> 📌 `MswProvider`는 app 레이어에서만 `@/mocks`를 참조하는 유일한 지점입니다. shared·entities·features·layouts가
> `@/mocks`를 import하면 ESLint가 차단합니다 — msw가 프로덕션 번들에 딸려 들어가기 때문입니다.
> `NEXT_PUBLIC_API_MOCKING=enabled`가 아니면 워커 모듈을 동적 import하지 않으므로 실제로 내려오지도 않습니다.

QueryClient 생성은 `src/shared/lib/query-client.tsx`가 담당합니다.

```tsx
// src/shared/lib/query-client.tsx (발췌)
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

export const getQueryClient = () => {
  if (isServer) {
    return makeQueryClient(); // 서버는 요청마다 새 클라이언트 (캐시 격리)
  }
  if (!browserQueryClient) browserQueryClient = makeQueryClient(); // 브라우저는 싱글턴
  return browserQueryClient;
};
```

---

## 🔍 layout.tsx에서 사용

실물: `src/app/layout.tsx` — Pretendard 폰트(next/font/local, `src/app/fonts/`), 테마 스크립트,
브랜드 토큰 SSR 주입까지 루트에서 한 번에 배선합니다.

```tsx
// src/app/layout.tsx (Providers 배선 중심 발췌 — metadata 전문은 실물 파일 참고)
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
  // …description·alternates·openGraph·twitter·robots·icons는 실물 파일에 있습니다.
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

---

## 💡 설계 포인트

| 항목                               | 이유                                                                                                                                                                          |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isServer` 분기 + 브라우저 싱글턴  | 서버는 요청마다 새 QueryClient(캐시 격리), 브라우저는 1회만 생성                                                                                                              |
| `ThemeProvider` + `customTokens`   | DS 테마 상태 관리 + 브랜드 primary(#00aeff) 런타임 적용                                                                                                                       |
| `<ThemeScript />` (head)           | hydration 전에 저장된 테마를 `data-theme`으로 주입 — FOUC 방지                                                                                                                |
| `storageKey={THEME_STORAGE_KEY}`   | `ThemeScript`·`ThemeProvider`가 **같은 키**를 봐야 함 — DS 기본 키는 같은 오리진의 다른 itandsy 앱과 모드를 공유하므로 프로젝트 고유 값 사용 (`src/shared/config/theme.ts`)   |
| `useAuthStore.persist.rehydrate()` | auth 스토어는 `skipHydration`이라 마운트 후 수동 복원 — SSR HTML과 첫 클라이언트 렌더 불일치 방지 ([Zustand 스토어 규칙](../08-state-management/Zustand-스토어-규칙.md) 참고) |
| `brandVars` 인라인 주입            | 커스텀 브랜드 토큰을 SSR `<html>`에 미리 심어 첫 페인트 색 깜빡임 제거                                                                                                        |
| `suppressHydrationWarning`         | ThemeScript가 html 속성을 먼저 바꾸므로 속성 불일치 경고 억제                                                                                                                 |
| `<Toaster />` 루트 1회             | 명령형 `toast()` API의 렌더 슬롯 — `Providers` 내부에 1회, 중복 배치 금지                                                                                                     |
| `next/font/local`                  | Pretendard preload + 폭 보정 폴백으로 레이아웃 시프트(CLS) 0                                                                                                                  |

### 테마 소비 규칙

- ✅ 시맨틱 토큰 유틸 사용: `bg-background-normal-normal`, `text-label-normal`, `bg-primary-normal`
- ❌ `dark:` variant 사용 금지 — `:root[data-theme]` 캐스케이드가 같은 클래스로 라이트/다크를 자동 전환합니다

---

## 📌 새 Provider 추가 시

`src/app/providers/Providers.tsx`의 트리에 중첩합니다. 순서는 "바깥 = 앱 전역 인프라, 안쪽 = UI 문맥"을 유지하세요.

```tsx
// src/app/providers/Providers.tsx (발췌) - 예: 인증 컨텍스트 추가
return (
  <QueryProvider>
    <AuthProvider>
      <ThemeProvider customTokens={customThemeTokens}>
        {children}
        <Toaster />
      </ThemeProvider>
    </AuthProvider>
  </QueryProvider>
);
```

| 상태 종류              | Provider 필요 여부                                        |
| ---------------------- | --------------------------------------------------------- |
| 서버 상태 (API 데이터) | `QueryClientProvider` (기본 제공)                         |
| 클라이언트 전역 상태   | ❌ 불필요 — zustand v5는 Provider 없이 스토어 직접 import |
| 테마                   | `ThemeProvider` + `ThemeScript` (기본 제공)               |
| 토스트                 | `<Toaster />` 루트 1회 (기본 제공)                        |

---

**관련 문서**:

- [Zustand 스토어 규칙](../08-state-management/Zustand-스토어-규칙.md)
- [TanStack Query 사용법](../08-state-management/TanStack-Query-사용법.md)

**최종 업데이트**: 2026년 7월 16일
