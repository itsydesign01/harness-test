# 04 · 애니메이션 · 다크모드 · 성능 최적화 · 에러 처리

> **시리즈:** [목차로 돌아가기 → 00-INDEX.md](./00-INDEX.md)
> **이전 파일:** [03-responsive-a11y.md](./03-responsive-a11y.md) | **다음 파일:** [05-real-components.md](./05-real-components.md)
> **스택 기준:** Next.js 16 (App Router · Turbopack) · React 19.2 · Tailwind v4.3 · `@itandsy/design-system`

---

## 📋 목차

- [10. 애니메이션 패턴](#10-애니메이션-패턴)
- [11. 다크모드 & 테마 시스템](#11-다크모드--테마-시스템)
- [12. 성능 최적화](#12-성능-최적화)
- [13. 에러 처리 패턴](#13-에러-처리-패턴)

---

## 10. 애니메이션 패턴

### 10-1. Tailwind CSS 기본 애니메이션

```tsx
/**
 * Tailwind 내장 애니메이션 클래스:
 * animate-spin  : 360도 회전 (로딩 스피너)     | animate-ping   : 퍼져나가는 효과 (알림 뱃지)
 * animate-pulse : 깜빡이는 효과 (스켈레톤 로더) | animate-bounce : 위아래 바운스
 *
 * transition + duration + ease 조합으로 hover/focus 애니메이션.
 * 색상은 항상 시맨틱 토큰(bg-primary-normal 등)으로 — 다크모드가 공짜로 따라옵니다.
 */

// 로딩 스피너
<svg className="h-5 w-5 animate-spin text-static-white" viewBox="0 0 24 24">
  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
</svg>

// 알림 뱃지 (핑 효과)
<span className="relative inline-flex">
  <button>알림</button>
  <span className="absolute top-0 right-0 flex h-3 w-3">
    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-status-negative opacity-75" />
    <span className="relative inline-flex h-3 w-3 rounded-full bg-status-negative" />
  </span>
</span>
```

```tsx
// 스켈레톤 로더 — 1순위는 디자인 시스템 Skeleton (shimmer 내장, relative 부모를 가득 채움)
import { Skeleton } from "@itandsy/design-system";

function SkeletonCard() {
  return (
    <div className="rounded-dialog border border-line-normal-normal p-4">
      <div className="relative h-48">
        <Skeleton /> {/* 이미지 자리 */}
      </div>
      <div className="mt-4 space-y-2">
        <div className="relative h-4">
          <Skeleton />
        </div>{" "}
        {/* 제목 자리 */}
        <div className="relative h-4 w-3/4">
          <Skeleton />
        </div>{" "}
        {/* 설명 자리 */}
      </div>
    </div>
  );
}

// 직접 만들 땐 animate-pulse + 시맨틱 토큰 — bg-gray-200 같은 팔레트 직접 참조는 ❌
<div className="h-4 animate-pulse rounded bg-fill-normal" />;
```

```tsx
// 부드러운 hover 트랜지션 (트랜지션 데모 — 실전 버튼은 DS Button을 import하세요)
<button className="rounded-mediumButton bg-primary-normal px-4 py-2 text-static-white transition-all duration-200 ease-in-out hover:-translate-y-0.5 hover:bg-primary-strong hover:shadow-normal active:translate-y-0 active:shadow-none">
  호버 버튼
</button>
```

### 10-2. 커스텀 키프레임 — Tailwind v4 CSS-first (`@theme`)

```css
/**
 * Tailwind v4에는 tailwind.config.ts가 없습니다 (CSS-first).
 * 커스텀 키프레임과 애니메이션 토큰은 src/app/globals.css의 @theme 블록에 선언하면
 * animate-fade-in 같은 유틸이 자동 생성됩니다.
 */

/* src/app/globals.css — 같은 요령으로 fade-out/slide-down 등도 추가 */
@theme {
  --animate-fade-in: fade-in 0.15s ease-out;
  --animate-slide-up: slide-up 0.2s ease-out;
  --animate-zoom-in: zoom-in 0.15s ease-out;

  @keyframes fade-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
  @keyframes slide-up {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  @keyframes zoom-in {
    from {
      opacity: 0;
      transform: scale(0.95);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }
}
```

```tsx
/**
 * 모달에 animate-zoom-in 적용 (키프레임 데모 — 실전 모달은 DS Dialog가 접근성까지 처리)
 */
type ModalProps = { isOpen: boolean; onClose: () => void; children: React.ReactNode };

function AnimatedModal({ isOpen, onClose, children }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* 오버레이는 fade-in, 모달 박스는 zoom-in — radius·배경·그림자 모두 토큰 유틸 */}
      <div className="animate-fade-in absolute inset-0 bg-static-black/50" onClick={onClose} />
      <div className="animate-zoom-in relative z-10 w-full max-w-md rounded-dialog bg-background-normal-normal p-6 shadow-strong">
        {children}
      </div>
    </div>
  );
}
```

### 10-3. Framer Motion 연동

```bash
pnpm add framer-motion
```

```tsx
"use client"; // motion 컴포넌트는 클라이언트 전용 — App Router에서는 지시어 필수

import { motion, AnimatePresence } from "framer-motion";

/**
 * AnimatePresence: 컴포넌트가 마운트/언마운트될 때 애니메이션 적용.
 * isOpen이 false여도 exit 애니메이션이 끝날 때까지 DOM에 유지.
 * initial(첫 마운트) → animate(마운트 후) → exit(언마운트 시) 순서로 상태를 선언합니다.
 */
function FramerModal({ isOpen, onClose, children }: ModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="w-full max-w-md rounded-dialog bg-background-normal-normal p-6"
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * 리스트 아이템 순차 애니메이션 — delay: index * 0.05로 순차 등장
 */
{
  items.map((item, index) => (
    <motion.li
      key={item}
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      {item}
    </motion.li>
  ));
}
```

---

## 11. 다크모드 & 테마 시스템

### 11-1. 이 프로젝트의 다크모드 — `:root[data-theme]` 캐스케이드

`@itandsy/design-system`의 `theme.css`가 라이트 기본값을 `@theme`으로 선언하고,
`[data-theme="dark"]`에서 같은 CSS 변수를 오버라이드합니다. 토큰 유틸이 `var(--color-…)`를
참조하므로 **같은 클래스가 라이트/다크에서 자동 전환**됩니다. 런타임 비용 0.

```tsx
// ❌ dark: variant — 이 프로젝트에서 금지
//    (구버전 react-common은 darkMode:["class"]라 dark:가 실존했지만,
//     신버전 DS는 제로 런타임 캐스케이드 — dark:를 쓰면 토큰과 어긋난 이중 관리가 됩니다)
<div className="bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100">…</div>

// ✅ 시맨틱 토큰 — 같은 클래스가 두 테마에서 자동 전환
<div className="bg-background-normal-normal text-label-normal">
  <h1 className="text-heading1-bold">타이틀</h1>
  <p className="text-label-neutral">설명</p>
</div>
```

| 용도             | 토큰 유틸 예시                                                         |
| ---------------- | ---------------------------------------------------------------------- |
| 페이지/카드 배경 | `bg-background-normal-normal` `bg-background-normal-alternative`       |
| 표면·placeholder | `bg-fill-normal` `bg-fill-alternative`                                 |
| 본문/보조 텍스트 | `text-label-normal` `text-label-neutral` `text-label-alternative`      |
| 브랜드 강조      | `bg-primary-normal` `text-primary-normal` `hover:bg-primary-strong`    |
| 상태 표현        | `text-status-negative` `text-status-positive` `text-status-cautionary` |
| 테두리           | `border-line-normal-normal` `border-line-normal-neutral`               |

> 📌 팔레트 토큰(`--color-global-*`)을 직접 참조하지 마세요. 시맨틱 alias로만 소비해야
> 다크 전환이 따라옵니다. 상세: [../09-libraries/optional/itandsy-design-system.md](../09-libraries/optional/itandsy-design-system.md)

### 11-2. 다크모드 토글 — `useTheme` (직접 만들지 마세요)

localStorage 저장·시스템 감지·FOUC 방지가 모두 DS에 준비되어 있습니다.
배선은 보일러플레이트 실물에 이미 완료:

```tsx
// src/app/layout.tsx (실물 발췌) — ThemeScript가 hydration 전에 data-theme을 심어 FOUC 방지
//   (data-theme은 하드코딩하지 않음 — ThemeScript가 storageKey의 저장값으로 설정)
<html lang="ko" className={pretendard.variable} style={brandVars} suppressHydrationWarning>
  <head>
    <ThemeScript storageKey={THEME_STORAGE_KEY} />
  </head>
  …
</html>

// src/app/providers/Providers.tsx (실물 발췌) — ThemeProvider가 모드 상태·브랜드 토큰을 관리
<ThemeProvider customTokens={customThemeTokens} storageKey={THEME_STORAGE_KEY}>{children}</ThemeProvider>
```

```tsx
"use client";

import { useTheme } from "@itandsy/design-system";

/**
 * 다크모드 토글 버튼. useTheme는 ThemeProvider 하위에서만 사용 가능 — mode: "light" | "dark".
 * 새로고침 유지는 실물이 이미 배선 — ThemeProvider·ThemeScript 양쪽에 같은 storageKey
 * (shared/config/theme.ts의 THEME_STORAGE_KEY)를 지정해 localStorage 영속·복원됩니다.
 */
function ThemeToggle() {
  const { mode, toggleMode } = useTheme();

  return (
    <button
      onClick={toggleMode}
      aria-label={mode === "dark" ? "라이트 모드로 전환" : "다크 모드로 전환"}
      className="rounded-lg p-2 hover:bg-fill-normal"
    >
      {mode === "dark" ? "☀️" : "🌙"}
    </button>
  );
}
```

### 11-3. CSS 변수 기반 테마 시스템 — 토큰 공급원은 `theme.css`

```css
/* src/app/globals.css (실물 발췌) — 토큰은 DS theme.css가 공급 */
@layer theme, base, components, itandsy, utilities;

@import "tailwindcss";
@import "@itandsy/design-system/theme.css"; /* 토큰 원본 — 유틸 생성 공급원 */
@import "@itandsy/design-system/styles.css" layer(itandsy); /* DS 컴포넌트 스타일 — itandsy 레이어로 격리, 항상 theme.css 뒤 */
```

```css
/* theme.css의 개념 구조 (node_modules 안 — 직접 수정 금지) */
@theme {
  --color-primary-normal: /* 라이트 값 */; /* → bg-primary-normal 유틸 생성 */
}
[data-theme="dark"] {
  --color-primary-normal: /* 다크 값 */; /* 클래스는 그대로, 값만 바뀜 ✅ */
}
```

```css
/* 앱 전용 토큰이 정말 필요할 때만 globals.css의 @theme에 추가 —
 * bg-brand-kakao / text-brand-kakao 유틸이 자동 생성됩니다. */
@theme {
  --color-brand-kakao: #fee500;
}

/* 다크에서 값이 달라야 하면 같은 변수를 [data-theme="dark"]에서 재정의 */
:root[data-theme="dark"] {
  --color-brand-kakao: #b8a600;
}
```

---

## 12. 성능 최적화

### 12-1. 메모이제이션 — 필요한 곳에만, 근거 없이 도배하지 않기

```tsx
"use client";

/**
 * React Compiler가 켜져 있습니다 (next.config.mjs의 reactCompiler: true).
 * 그래도 "모든 것을 memo/useCallback으로 감싸기"는 답이 아닙니다 — 비용이 확인된 곳에만 씁니다.
 * useState를 쓰는 클라이언트 컴포넌트이므로 "use client" 지시어가 필요합니다.
 */

// ✅ 기본값 — 가벼운 컴포넌트는 그냥 씁니다
type ProductCardProps = {
  id: string;
  name: string;
  price: number;
  onAddToCart: (id: string) => void;
};

function ProductCard({ id, name, price, onAddToCart }: ProductCardProps) {
  return (
    <div className="rounded-dialog border border-line-normal-normal p-4">
      <h3 className="text-body1-normal-bold">{name}</h3>
      <p className="text-label-neutral">{price.toLocaleString()}원</p>
      <button onClick={() => onAddToCart(id)}>장바구니 추가</button>
    </div>
  );
}

// ✅ 목록이 크고 리렌더 비용이 측정으로 확인됐다면 — memo + useCallback 세트로
const MemoProductCard = React.memo(ProductCard);

function ProductList({ products }: { products: Product[] }) {
  const [cartItems, setCartItems] = React.useState<string[]>([]);

  // memo된 자식에 넘기는 핸들러는 useCallback으로 참조를 고정해야 memo가 효과를 냅니다
  const handleAddToCart = React.useCallback((id: string) => setCartItems((prev) => [...prev, id]), []);

  return (
    <div className="grid grid-cols-3 gap-4">
      {products.map((product) => (
        <MemoProductCard key={product.id} {...product} onAddToCart={handleAddToCart} />
      ))}
    </div>
  );
}
```

### 12-2. `useMemo`를 쓰는 기준

```tsx
/**
 * 필터링·정렬 같은 파생 계산은 데이터가 크거나 렌더 빈도가 높으면 useMemo로 감쌉니다.
 * 작은 배열·저빈도 렌더라면 그냥 계산해도 충분합니다.
 */
function FilteredProductList({ products, searchQuery, sortBy }: FilterProps) {
  const filtered = React.useMemo(() => {
    const bySearch = products.filter((p) => p.name.toLowerCase().includes(searchQuery.toLowerCase()));
    return sortBy === "price"
      ? [...bySearch].sort((a, b) => a.price - b.price)
      : [...bySearch].sort((a, b) => a.name.localeCompare(b.name));
  }, [products, searchQuery, sortBy]);

  return filtered.map((p) => <ProductCard key={p.id} {...p} onAddToCart={addToCart} />);
}
```

수동 최적화가 정당화되는 경우:

- **비싼 파생 계산** (큰 배열 필터/정렬, 무거운 변환)을 렌더마다 반복하는 경우.
- 외부 라이브러리가 **참조 동일성을 계약으로 요구**하는 케이스, `useEffect` 의존성 안정화.
- React DevTools **Profiler로 측정해 확인된** 핫스팟 — 측정 없이 습관적으로 추가하지 않습니다.
- React Compiler가 켜져 있으므로 이 절의 지침은 "손으로 감싸지 않는다"가 기본입니다.

### 12-3. 코드 분할 — `next/dynamic` & `React.lazy`

```tsx
// 컴포넌트를 동적으로 import해서 번들 크기를 줄입니다.
// App Router에서는 next/dynamic이 표준 — React.lazy + Suspense도 그대로 동작합니다.

// ✅ Server Component에서 — 무거운 컴포넌트를 별도 청크로
import dynamic from "next/dynamic";

const HeavyChart = dynamic(() => import("./HeavyChart"), {
  loading: () => <SkeletonCard />,
});
```

```tsx
// ✅ ssr: false는 Client Component 안에서만 허용 (window 의존 컴포넌트 등)
"use client";

import dynamic from "next/dynamic";

const BrowserOnlyMap = dynamic(() => import("./BrowserOnlyMap"), {
  loading: () => <div>지도 로딩 중...</div>,
  ssr: false, // 서버에서 렌더링하지 않음
});

// 조건부 렌더와 조합하면 열기 전까지 청크를 내려받지 않습니다
{
  showAdmin && <AdminPanel />;
}
```

### 12-4. 이미지 최적화

```tsx
import Image from "next/image";

/**
 * Next.js Image: 자동 포맷 변환(이 프로젝트는 next.config.mjs에서 AVIF → WebP 순 협상),
 * 자동 크기 최적화, Lazy loading 기본 적용, CLS(레이아웃 이동) 방지.
 * 폰트 쪽 CLS는 layout.tsx의 next/font Pretendard가 제거합니다.
 */

// ✅ 정적 크기
<Image
  src="/hero.jpg"
  alt="히어로 이미지"
  width={1200}
  height={600}
  priority // LCP 이미지는 priority 추가 (lazy load 건너뜀)
  className="rounded-thumbnail object-cover"
/>

// ✅ fill 모드 — 부모 크기에 맞춤
<div className="relative h-64 w-full">
  <Image
    src={product.image}
    alt={product.name}
    fill
    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
    // sizes: 다양한 화면 크기에서 이미지가 차지할 너비 힌트
    // 브라우저가 적절한 크기의 이미지를 선택하는 데 사용
    className="rounded-thumbnail object-cover"
  />
</div>
```

---

## 13. 에러 처리 패턴

### 13-1. Error Boundary — `error.tsx` (App Router) + `react-error-boundary`

```tsx
/**
 * 라우트 세그먼트 단위 경계는 Next.js 컨벤션 파일 error.tsx가 표준.
 * 해당 세그먼트(하위 포함)에서 던져진 에러를 잡아 fallback UI를 보여줍니다.
 * 반드시 Client Component여야 합니다.
 */

// src/app/products/error.tsx
"use client";

import { Button } from "@itandsy/design-system";

export default function ProductsError({
  error,
  reset,
}: {
  error: Error & { digest?: string }; // digest: 서버 로그와 대조용 해시
  reset: () => void; // 세그먼트 리렌더 재시도
}) {
  return (
    <div role="alert" className="rounded-dialog border border-line-normal-normal p-6 text-center">
      <h2 className="text-body1-normal-bold text-status-negative">문제가 발생했어요</h2>
      <p className="mt-2 text-label-neutral">{error.message}</p>
      <Button className="mt-4" size="small" onClick={reset}>
        다시 시도
      </Button>
    </div>
  );
}
```

```tsx
/**
 * 페이지보다 작은 위젯 단위 경계가 필요하면 react-error-boundary를 씁니다.
 * (루트 layout 자체의 에러는 src/app/global-error.tsx가 마지막 방어선)
 */

// pnpm add react-error-boundary
"use client";

import { usePathname } from "next/navigation";
import { ErrorBoundary, type FallbackProps } from "react-error-boundary";

function ErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  return (
    <div role="alert" className="rounded-dialog bg-background-normal-alternative p-4 text-center">
      <p className="text-status-negative">{error.message}</p>
      <button onClick={resetErrorBoundary} className="mt-2 text-primary-normal">
        다시 시도
      </button>
    </div>
  );
}

function DashboardWidgets() {
  const pathname = usePathname();

  return (
    <ErrorBoundary
      FallbackComponent={ErrorFallback}
      // 에러 로깅 (Sentry 등에 전송)
      onError={(error, info) => {
        console.error("컴포넌트 에러:", error, info);
        // Sentry.captureException(error);
      }}
      // 라우트가 바뀌면 에러 상태 리셋
      resetKeys={[pathname]}
    >
      <RevenueChart /> {/* 이 위젯이 죽어도 나머지 대시보드는 살아있음 ✅ */}
    </ErrorBoundary>
  );
}
```

### 13-2. 비동기 에러 처리 — axios API 레이어 + TanStack Query v5

```ts
// src/shared/lib/axios.ts(실물)의 공용 axiosInstance를 사용합니다.
// baseURL·Bearer 헤더 첨부·401 토큰 갱신은 인터셉터가 처리하므로,
// API 함수는 경로와 타입만 다루고 4xx/5xx는 AxiosError로 자연스럽게 throw됩니다.

// entities/product/product.api.ts — 브라우저 전용 (Query 훅에서만 호출)
import { axiosInstance } from "@/shared/lib/axios";
import type { ApiResponse } from "@/shared/types/common.type";

import type { Product } from "./product.type";

export const getProduct = async (id: string): Promise<Product> => {
  const { data } = await axiosInstance.get<ApiResponse<Product>>(`/products/${id}`);
  return data.data;
};
```

서버 컴포넌트는 위 API 함수를 재사용할 수 없습니다 — `axiosInstance`가 브라우저 전용이라
서버에서 호출하면 500으로 죽습니다. 서버 쪽 정본인 `serverFetch`를 쓰고, 실패는 그대로 던져
`error.tsx`가 받게 합니다 (정본: [TanStack Query 사용법 § 서버 컴포넌트와의 역할 분담](../08-state-management/TanStack-Query-사용법.md#-서버-컴포넌트와의-역할-분담)).

```tsx
// ✅ Server Component — try/catch 없이 던지면 위 13-1의 error.tsx가 받습니다
//    (serverFetch는 2xx가 아니면 ServerFetchError를 던집니다)
import { serverFetch } from "@/shared/lib/server-fetch";

import type { Product } from "@/entities/product";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; // Next 16: params는 Promise — await 필수

  const product = await serverFetch<Product>(`/products/${encodeURIComponent(id)}`, { cache: "no-store" });

  return <ProductDetail product={product} />;
}
```

```tsx
// ✅ Client Component — useAsync 같은 상태 머신을 직접 만들지 않고 TanStack Query v5를 씁니다
"use client";

import { useQuery } from "@tanstack/react-query";
import { getUserProfile } from "@/entities/user";

function UserProfile({ userId }: { userId: string }) {
  const {
    data: user,
    status,
    error,
    refetch,
  } = useQuery({
    queryKey: ["user", userId],
    queryFn: () => getUserProfile(userId),
  });

  // v5: status는 "pending" | "error" | "success" — 각 상태를 명시적으로 처리
  if (status === "pending") return <SkeletonCard />;
  if (status === "error") {
    return <ErrorFallback error={error} resetErrorBoundary={() => refetch()} />;
  }

  // status === "success" 분기에서만 user가 non-null (타입 안전)
  return <div>{user.name}</div>;
}
```

> 💡 `QueryClient` 기본 옵션(staleTime·retry 등)은 실물 `src/shared/lib/query-client.tsx`에서 관리합니다.
> `isAxiosError(error)`로 `error.response?.status`를 분기하면 도메인별 에러 정책을 처리할 수 있고
> (401 갱신·리다이렉트는 인터셉터가 담당), 인증 게이트 자체는 [`src/proxy.ts`](../07-nextjs-specific/프록시.md)가 담당합니다.

---

**최종 업데이트**: 2026년 8월 21일
