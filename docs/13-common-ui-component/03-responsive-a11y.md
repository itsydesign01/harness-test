# 03 · 반응형 구현 & 접근성 (a11y)

> **시리즈:** [목차로 돌아가기 → 00-INDEX.md]
> **이전 파일:** 02-component-patterns.md | **다음 파일:** 04-animation-theme-perf.md

---

## 8. 반응형 구현 — Tailwind v4 방식 완전 정복

### 왜 `useMediaQuery`나 `window.innerWidth`를 쓰면 안 되는가?

```
❌ useMediaQuery / window.innerWidth의 문제점:

1. 서버 컴포넌트에서 사용 불가
   - 훅(use*)은 클라이언트 컴포넌트에서만 동작
   - window 객체는 서버(Node.js)에 존재하지 않음

2. 화면 깜빡임(Flash of Incorrect Content, FOIC) 발생
   ┌─────────────────────────────────────────────┐
   │ 1. 서버가 HTML 생성 (window 없음)            │
   │    → isMobile = false → 데스크탑 레이아웃   │
   │                                             │
   │ 2. 브라우저에 전달 (모바일인데 데스크탑 UI) │
   │    → 사용자 눈에 잠깐 보임!                 │
   │                                             │
   │ 3. JS 로드 후 useMediaQuery 실행            │
   │    → isMobile = true 감지                   │
   │                                             │
   │ 4. 리렌더 → 모바일 레이아웃으로 교체        │
   │    → 사용자 눈에 깜빡! 💥                   │
   └─────────────────────────────────────────────┘

✅ Tailwind prefix가 정답인 이유:
   - 순수 CSS → JS 없음 → 깜빡임 없음
   - 서버/클라이언트 어디서나 동일하게 동작
   - 서버 컴포넌트, 클라이언트 컴포넌트 모두 OK
```

> 📌 **그래도 JS 분기가 필요하다면** 이 저장소의 [use-media-query.ts](../../src/shared/hooks/use-media-query.ts)를
> 쓰세요(직접 `window.innerWidth`를 읽거나 훅을 새로 만들지 않습니다). `useSyncExternalStore` 기반이라
> 서버 스냅샷이 안정적이고, 브레이크포인트 값도 DS `theme.css`(sm 600 / md 992 / lg 1200)와 맞춰져 있습니다.
> 단 **첫 렌더에서는 모든 플래그가 `false`** 이므로 레이아웃을 통째로 분기하면 위의 깜빡임이 그대로 재현됩니다 —
> 레이아웃은 CSS로, 훅은 "포털 위치 결정"처럼 CSS로 표현할 수 없는 판단에만 씁니다.

### 8-1. 브레이크포인트 & 모바일 퍼스트 — DS 기준으로 재정의됨

```
이 프로젝트의 브레이크포인트 (Tailwind 기본값 아님!):
  @itandsy/design-system theme.css가 @theme의 --breakpoint-*를 재정의한다.

  기본값(prefix 없음): 0px 이상    → 모바일 (모든 화면에 적용)
  xs:                 0px 이상    → globals.css에서 손 선언 (DS 패리티용)
  sm:                 600px 이상  → 태블릿 세로
  md:                 992px 이상  → 태블릿 가로, 작은 데스크탑
  lg:                 1200px 이상 → 데스크탑
  detail-desktop:     1366px 이상 → 상세 페이지 와이드 레이아웃 (커스텀)

⚠️ Tailwind 기본 sm(640)/md(768)/lg(1024)과 다르다 — 피그마 그리드 스펙과 1:1.
⚠️ xl:/2xl:은 DS가 재정의하지 않은 Tailwind 기본값(1280/1536)이라 피그마 스펙과 어긋난다.
   레이아웃 분기는 sm/md/lg + detail-desktop 안에서 끝내고, xl 이상이 꼭 필요하면
   그 값이 어느 스펙에서 왔는지 근거를 남긴다.

핵심 규칙: 작은 화면이 기본값, 큰 화면에 prefix
  className="text-body2-normal-regular md:text-body1-normal-regular"
  → 모바일: body2 스케일
  → 992px 이상: body1 스케일
```

```tsx
// 실무 반응형 패턴 모음

// ✅ 레이아웃 — 모바일 세로 → md(992px) 이상 가로
<div className="flex flex-col gap-4 md:flex-row">
  <aside className="w-full md:w-64">사이드바</aside>
  <main className="flex-1">메인 콘텐츠</main>
</div>

// ✅ 그리드 — 열 개수는 prefix로, 거터는 webResponsive 토큰으로 (prefix 불필요, 8-2 참고)
<div className="grid grid-cols-1 gap-x-webResponsive-gutter-horizontal gap-y-webResponsive-gutter-vertical sm:grid-cols-2 lg:grid-cols-3">
  {items.map((item) => <Card key={item.id} {...item} />)}
</div>

// ✅ 타이포그래피 — DS 스케일을 단계 상승
<h1 className="text-heading2-bold md:text-heading1-bold lg:text-display2-bold">
  메인 타이틀
</h1>

// ✅ 보이기/숨기기
<nav className="hidden md:flex">데스크탑 네비</nav>
<button className="md:hidden">모바일 햄버거 메뉴</button>

// ✅ 페이지 공통 여백 — prefix가 아예 필요 없다 (8-2 참고)
<section className="px-webResponsive-margin pt-webResponsive-top pb-webResponsive-bottom">
  콘텐츠
</section>
```

### 8-2. webResponsive 토큰 — prefix 없는 반응형 spacing

DS 레이아웃 간격은 `webResponsive-*` 토큰을 씁니다. 유틸 하나가 CSS 변수를 참조하고, 그 변수가 `@media`에서 재정의되므로 **브레이크포인트 prefix 없이** 뷰포트에 따라 값이 자동으로 바뀝니다.

| 토큰 유틸                               | xs (0~) | sm (600~) | md (992~) | lg (1200~) |
| --------------------------------------- | ------- | --------- | --------- | ---------- |
| `pt-webResponsive-top`                  | 20px    | 32px      | 48px      | 64px       |
| `pb-webResponsive-bottom`               | 32px    | 32px      | 32px      | 48px       |
| `px-webResponsive-margin`               | 16px    | 24px      | 24px      | 48px       |
| `gap-x-webResponsive-gutter-horizontal` | 8px     | 16px      | 20px      | 20px       |
| `gap-y-webResponsive-gutter-vertical`   | 20px    | 28px      | 32px      | 32px       |
| `gap-webResponsive-gutter-large`        | 32px    | 48px      | 64px      | 80px       |
| `gap-webResponsive-gutter-medium`       | 20px    | 28px      | 32px      | 48px       |
| `max-w-webResponsive-dialog-max-width`  | 360px   | 400px     | 480px     | 560px      |

```tsx
// ❌ 손으로 브레이크포인트 분기 — DS 그리드 스펙과 어긋나기 쉬움
<section className="pt-5 sm:pt-8 md:pt-12 lg:pt-16">

// ✅ 토큰 하나로 끝 — 20 → 32 → 48 → 64px 자동 전환
<section className="pt-webResponsive-top">
```

> 📌 `appResponsive-*`는 모바일 앱 웹뷰용 토큰입니다. 웹 보일러플레이트에서는 쓰지 않습니다.

### 8-3. Tailwind prefix를 tv()에 녹이기

```tsx
/**
 * tv(tailwind-variants)의 variant에 반응형 prefix를 직접 내장하는 패턴.
 * 컴포넌트를 사용하는 쪽에서 반응형을 신경 쓸 필요 없음.
 */
import { tv } from "tailwind-variants";

const cardVariants = tv({
  base: "rounded-dialog border border-line-normal-normal bg-background-normal-normal shadow-normal",
  variants: {
    /** 카드 레이아웃 variant — 반응형 포함 */
    layout: {
      // 모바일: 세로 스택, md(992px) 이상: 가로 나열
      horizontal: "flex flex-col gap-4 md:flex-row md:items-center",
      // 모바일: 1열, sm: 2열, lg: 3열 — 거터는 webResponsive 토큰
      grid: "grid grid-cols-1 gap-x-webResponsive-gutter-horizontal gap-y-webResponsive-gutter-vertical sm:grid-cols-2 lg:grid-cols-3",
      vertical: "flex flex-col gap-4",
    },
    /** 패딩 variant — 반응형 포함 */
    padding: {
      sm: "p-3 md:p-4",
      md: "p-4 md:p-6",
      lg: "p-6 md:p-8 lg:p-10",
    },
  },
  defaultVariants: { layout: "vertical", padding: "md" },
});

// 사용: 반응형이 자동으로 들어감
<Card layout="horizontal">
  <img className="w-full rounded-thumbnail md:w-40" src="..." />
  <div>내용</div>
</Card>;
```

### 8-4. Responsive Props 패턴

> 📌 **Tailwind v4 주의**: v4는 소스 파일을 정적 스캔해서 **완전한 클래스 리터럴만** CSS로 생성합니다. 구버전 문서처럼 런타임에 `` `${prefix}${cls}` ``로 문자열을 조합하면 해당 클래스의 CSS가 아예 만들어지지 않습니다. 브레이크포인트별 완성 클래스를 맵에 **리터럴로** 박아두세요.

```tsx
import { cn } from "@itandsy/design-system";

/**
 * Responsive Props 패턴 — Chakra UI / MUI 스타일로 브레이크포인트별 값 지정.
 *
 * 사용:
 * size="sm"                         → 항상 sm
 * size={{ base: "sm", md: "lg" }}   → 모바일 sm, md(992px) 이상 lg
 */

// 브레이크포인트(DS: sm 600 / md 992 / lg 1200)별 완성 클래스 맵
const BUTTON_SIZE_MAP = {
  base: {
    sm: "h-8 px-3 text-label2-medium",
    md: "h-10 px-4 text-label1-normal-medium",
    lg: "h-12 px-6 text-body1-normal-medium",
  },
  sm: {
    sm: "sm:h-8 sm:px-3 sm:text-label2-medium",
    md: "sm:h-10 sm:px-4 sm:text-label1-normal-medium",
    lg: "sm:h-12 sm:px-6 sm:text-body1-normal-medium",
  },
  md: {
    sm: "md:h-8 md:px-3 md:text-label2-medium",
    md: "md:h-10 md:px-4 md:text-label1-normal-medium",
    lg: "md:h-12 md:px-6 md:text-body1-normal-medium",
  },
  lg: {
    sm: "lg:h-8 lg:px-3 lg:text-label2-medium",
    md: "lg:h-10 lg:px-4 lg:text-label1-normal-medium",
    lg: "lg:h-12 lg:px-6 lg:text-body1-normal-medium",
  },
} as const;

type Breakpoint = keyof typeof BUTTON_SIZE_MAP; // "base" | "sm" | "md" | "lg"
type SizeKey = keyof (typeof BUTTON_SIZE_MAP)["base"]; // "sm" | "md" | "lg"

/** 단일 값 또는 브레이크포인트별 값을 받는 타입 */
type ResponsiveValue<T> = T | Partial<Record<Breakpoint, T>>;

/**
 * ResponsiveValue를 Tailwind 클래스 문자열로 변환.
 * 맵 조회만 하므로 모든 클래스가 소스에 리터럴로 존재 → v4 스캔 OK.
 */
function resolveResponsiveSize(value: ResponsiveValue<SizeKey> | undefined): string {
  if (value === undefined) return "";

  // 단일 문자열 값이면 base 맵에서 조회
  if (typeof value === "string") return BUTTON_SIZE_MAP.base[value];

  // 객체이면 브레이크포인트별 완성 클래스를 합침
  return Object.entries(value)
    .map(([bp, size]) => BUTTON_SIZE_MAP[bp as Breakpoint][size as SizeKey])
    .join(" ");
}

type ButtonResponsiveProps = {
  /** 반응형 사이즈 — 단일 값 또는 브레이크포인트별 지정 */
  size?: ResponsiveValue<SizeKey>;
  children: React.ReactNode;
  className?: string;
};

function ButtonResponsive({ size = "md", children, className }: ButtonResponsiveProps) {
  return (
    <button
      className={cn(
        "rounded-mediumButton bg-primary-normal text-static-white transition-colors hover:bg-primary-strong",
        resolveResponsiveSize(size),
        className,
      )}
    >
      {children}
    </button>
  );
}

// 사용
<ButtonResponsive size="sm">항상 sm</ButtonResponsive>
<ButtonResponsive size={{ base: "sm", md: "md", lg: "lg" }}>반응형 버튼</ButtonResponsive>
// 결과 클래스: "h-8 px-3 ...  md:h-10 md:px-4 ...  lg:h-12 lg:px-6 ..."
```

### 8-5. Container Queries — 부모 크기 기준 반응형

```
화면 너비 기준 반응형의 한계:
  ┌───────────────────────────────────────┐
  │  사이드바(240px)  │  콘텐츠(984px)   │  ← 1224px 화면
  │                   │                  │
  │  카드가 여기에 있으면 실제로 좁음      │
  │  md: 로 분기해도 화면은 1224px라서   │
  │  "넓은 레이아웃"이 적용돼버림 😩     │
  └───────────────────────────────────────┘

Container Query 방식:
  카드의 부모 컨테이너 크기 기준으로 스타일 변경
  → 어디에 배치되든 알아서 맞춤! ✅
```

> 💡 **Tailwind v4는 Container Queries가 코어에 내장**되어 있습니다. 플러그인 설치도, 설정 파일도 필요 없습니다. (`@tailwindcss/container-queries` 플러그인과 `tailwind.config` 등록은 v3 시절 이야기입니다.)

```tsx
/**
 * Container Queries 사용법:
 * 1. 부모에 @container 클래스 추가
 * 2. 자식에서 @sm: @md: @lg: prefix 사용
 *    (화면 너비가 아닌 부모 컨테이너 너비 기준)
 *
 * v4 내장 컨테이너 브레이크포인트 (--container-* 스케일):
 * @3xs 256px / @2xs 288px / @xs 320px / @sm 384px
 * @md 448px / @lg 512px / @xl 576px / @2xl 672px
 * 임의 값도 가능: @min-[400px]:flex-row
 */
import Image from "next/image";

function ProductCard({ title, image, description, price }: ProductCardProps) {
  return (
    // 1. 부모에 @container 추가
    <div className="@container rounded-dialog border border-line-normal-normal bg-background-normal-normal p-4">
      {/* 컨테이너 448px 이상이면 가로 배치 */}
      <div className="flex flex-col gap-4 @md:flex-row">
        <div className="relative aspect-video w-full @md:size-40">
          <Image src={image} alt={title} fill className="rounded-thumbnail object-cover" />
        </div>
        <div className="flex-1">
          <h3 className="text-body1-normal-bold @md:text-heading4-bold">{title}</h3>
          <p className="mt-1 text-body2-normal-regular text-label-alternative">{description}</p>
          <p className="mt-2 text-body1-normal-bold text-primary-normal">{price}</p>
        </div>
      </div>
    </div>
  );
}

// 이 카드는 어디에 넣어도 스스로 레이아웃 조절
// 사이드바(좁음) → 세로 레이아웃
// 메인 영역(넓음) → 가로 레이아웃 ✅
```

### 8-6. 서버 컴포넌트에서 UA 기반 기기 감지

```tsx
/**
 * Next.js 16 App Router에서 서버 컴포넌트가 기기 타입을 감지하는 방법.
 * useMediaQuery 없이 서버에서 처리 → 깜빡임 없음.
 *
 * ⚠️ Next.js 16: headers()/cookies()/params는 async request API — 반드시 await.
 *
 * 주의 1: UA 감지는 정확하지 않을 수 있음 (태블릿, 폴더블 등)
 *   미세한 스타일 조정은 Tailwind prefix/webResponsive 토큰이 맞고,
 *   완전히 다른 컴포넌트를 렌더링해야 할 때만 사용할 것.
 * 주의 2: headers()를 읽는 라우트는 동적 렌더링으로 전환됨 (정적 생성 불가).
 */

import { headers } from "next/headers";

type DeviceType = "mobile" | "tablet" | "desktop";

/**
 * 요청 헤더의 User-Agent로 기기 타입 감지.
 * Server Component에서만 호출 가능.
 */
async function getDeviceType(): Promise<DeviceType> {
  const headersList = await headers(); // Next 16: await 필수
  const ua = headersList.get("user-agent") ?? "";

  if (/mobile/i.test(ua) && !/tablet|ipad/i.test(ua)) return "mobile";
  if (/tablet|ipad/i.test(ua)) return "tablet";
  return "desktop";
}

// Server Component에서 사용
export default async function Layout({ children }: { children: React.ReactNode }) {
  const device = await getDeviceType();

  return (
    <div>
      {/* 기기 타입을 Client Component에 prop으로 전달 */}
      <Header isMobile={device === "mobile"} />

      {/* 모바일/데스크탑에서 완전히 다른 네비 구조 */}
      {device === "mobile" ? <MobileNav /> : <DesktopNav />}

      <main>{children}</main>
    </div>
  );
}
```

### 반응형 구현 최종 선택 가이드

```
상황                                        쓸 방법
──────────────────────────────────────────────────────────────────────────────
페이지 상하/좌우 여백, 그리드 거터        →  webResponsive-* 토큰 (prefix 불필요)
그 외 스타일의 화면 크기 분기             →  xs: sm: md: lg: prefix (0/600/992/1200)
variant에 반응형 내장하고 싶음            →  tv()에 prefix 직접 작성
prop을 화면 크기별로 다르게 주고 싶음     →  Responsive Props 패턴 (완성 클래스 맵)
사이드바 내부 카드 등 컨테이너 기준       →  Container Queries (@container — v4 내장)
서버에서 완전히 다른 UI 렌더링            →  await headers() User-Agent 감지

절대 쓰지 말 것:
  useMediaQuery              → 깜빡임 + 서버 컴포넌트 불가
  window.innerWidth          → SSR에서 에러
  dark: variant              → :root[data-theme] 캐스케이드가 담당, 시맨틱 토큰으로 자동 전환
  런타임 클래스 문자열 조합  → Tailwind v4가 CSS를 생성하지 못함 (8-4 참고)
  인라인 style 반응형        → Tailwind 무의미
```

---

## 9. 접근성 (a11y) — 실무 필수 패턴

> 접근성은 "장애인을 위한 것"이 아니라 모든 사용자 경험의 기반입니다.
> 잘 만들어진 접근성은 SEO, 키보드 사용자, 스크린 리더 사용자 모두를 아우릅니다.

### 9-1. `useId` — 고유 ID 생성

```tsx
"use client"; // useId 훅을 쓰므로 클라이언트 컴포넌트

/**
 * useId(): 서버/클라이언트 양쪽에서 안정적으로 고유한 ID 생성.
 *
 * ❌ 하지 말 것:
 *   const id = Math.random().toString() → SSR/CSR 불일치 → hydration 에러
 *   const id = "input-email"           → 여러 컴포넌트 인스턴스에서 id 충돌
 *
 * ✅ useId 사용:
 *   각 컴포넌트 인스턴스마다 고유하고 안정적인 id 생성
 *   React 19에서는 "«r1»", "«r2»" 형태로 생성됨 (React 18의 ":r1:"에서 변경)
 */

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  const id = React.useId();

  return (
    <div>
      {/* htmlFor와 input id를 연결 — 레이블 클릭 시 input 포커스 */}
      <label htmlFor={id}>{label}</label>
      {/* children에 id를 주입 */}
      {React.cloneElement(children as React.ReactElement, { id })}
    </div>
  );
}
```

### 9-2. ARIA 속성 패턴

```tsx
/**
 * 자주 쓰는 ARIA 속성 모음
 *
 * aria-label       : 요소의 이름 (텍스트가 없는 아이콘 버튼 등)
 * aria-labelledby  : 다른 요소의 id를 참조해서 이름 설정
 * aria-describedby : 보충 설명 요소 연결 (에러 메시지, 도움말 등)
 * aria-invalid     : 폼 유효성 에러 상태
 * aria-disabled    : 비활성화 상태 (실제 disabled와 별개)
 * aria-expanded    : 열림/닫힘 상태 (드롭다운, 아코디언 등)
 * aria-hidden      : 스크린 리더에서 숨기기
 * aria-live        : 동적 콘텐츠 변화 알림
 * role             : 요소의 역할 (button, dialog, alert 등)
 */

// 아이콘 버튼 — 텍스트가 없으므로 aria-label 필수
<button aria-label="장바구니에 추가" onClick={addToCart}>
  <ShoppingCartIcon />
</button>

// 에러가 있는 Input
<input
  aria-invalid={!!error}                    // 에러 있으면 true
  aria-describedby={error ? "email-error" : undefined}  // 에러 메시지와 연결
/>
{error && (
  <p id="email-error" role="alert" className="text-caption1-regular text-status-negative">
    {error}
  </p>
)}
// role="alert": 스크린 리더가 즉시 읽어줌

// 드롭다운 열림 상태
<button
  aria-expanded={isOpen}   // 열림: true, 닫힘: false
  aria-haspopup="listbox"  // 팝업 종류 (listbox, menu, dialog 등)
  onClick={toggle}
>
  선택하기
</button>

// 로딩 상태 버튼
<button
  aria-busy={isLoading}   // 로딩 중임을 알림
  disabled={isLoading}
>
  {isLoading ? "처리 중..." : "제출"}
</button>

// 데코레이션 요소 숨기기
<img src="decoration.png" alt="" aria-hidden="true" />
// alt=""는 장식 이미지, aria-hidden은 완전히 스크린 리더에서 숨김

// 동적 콘텐츠 알림 (Toast 등 — DS의 Toaster는 이미 처리되어 있음)
<div aria-live="polite" aria-atomic="true">
  {/* 이 div 안의 내용이 바뀌면 스크린 리더가 읽어줌 */}
  {toast}
</div>
```

### 9-3. 키보드 내비게이션

```tsx
/**
 * 키보드 접근성 패턴.
 * div, span 등 비인터랙티브 요소에 클릭 이벤트를 달 때 필수.
 */

// ✅ 가능하면 button/a 태그를 쓸 것 — 키보드 접근성이 기본 내장됨
<button onClick={handleClick}>클릭</button>
<a href="/page">링크</a>

// ❌ div에 onClick만 달면 — 키보드로 접근 불가!
<div onClick={handleClick}>클릭</div>  // Tab으로 포커스 안 됨

// ✅ div에 버튼 역할을 줄 때 — 세 가지 모두 필요
<div
  role="button"       // 스크린 리더에 버튼임을 알림
  tabIndex={0}        // Tab 키로 포커스 가능하게
  onClick={handleClick}
  onKeyDown={(e) => {
    // Enter, Space 키에 클릭 이벤트 트리거
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();  // Space의 스크롤 방지
      handleClick();
    }
  }}
>
  클릭
</div>
```

### 9-4. Focus Trap — 모달 포커스 가두기

> 📌 DS의 `Dialog`/`BottomSheet`/`DropdownMenu`는 Radix 기반이라 **focus trap, ESC 닫기, 포커스 복귀가 내장**되어 있습니다. 오버레이 UI는 우선 DS 컴포넌트를 쓰고, 직접 만들어야 할 때만 아래 패턴을 적용하세요.

```tsx
/**
 * Focus Trap:
 * 모달이 열렸을 때 Tab 키가 모달 밖으로 나가지 않게 가두는 패턴.
 *
 * 왜 필요한가:
 * - 모달이 열려 있는데 Tab을 계속 누르면 뒤 페이지 요소에 포커스가 가버림
 * - 스크린 리더 사용자나 키보드 사용자가 모달 밖으로 탈출해버림
 */

// pnpm add focus-trap-react
import FocusTrap from "focus-trap-react";

function Modal({ isOpen, onClose, children }: ModalProps) {
  if (!isOpen) return null;

  return (
    <FocusTrap
      focusTrapOptions={{
        // 모달 닫을 때 이전에 포커스 있던 곳으로 복귀
        returnFocusOnDeactivate: true,
        // 모달 열릴 때 자동 포커스할 요소 (없으면 첫 번째 포커스 가능 요소)
        initialFocus: "#modal-close-button",
      }}
    >
      <div role="dialog" aria-modal="true">
        <button id="modal-close-button" onClick={onClose}>
          닫기
        </button>
        {children}
      </div>
    </FocusTrap>
  );
}
```

### 9-5. 색상 대비 & 포커스 링

```tsx
/**
 * 접근성 스타일 체크리스트:
 *
 * 1. 색상 대비 비율 — WCAG AA 기준: 4.5:1 이상 (큰 텍스트는 3:1)
 *    팔레트(global-*)를 직접 고르지 말고 시맨틱 토큰을 쓸 것 —
 *    라이트/다크 양쪽에서 대비가 검증된 조합이 자동 적용된다.
 *    본문 text-label-normal / 보조 text-label-alternative / 비활성 text-label-disable
 *
 * 2. 포커스 링 — focus-visible 사용 (마우스 클릭 시에는 표시 안 함)
 *    focus: → 마우스 클릭에도 표시됨 (보기 싫을 수 있음)
 *    focus-visible: → 키보드 포커스 시에만 표시 ✅
 *
 * 3. 인터랙티브 요소 최소 크기 — 44x44px 이상 권장 (모바일 터치)
 */

// 포커스 링 스타일 예시
const buttonBase = [
  "inline-flex items-center justify-center rounded-mediumButton",
  // focus-visible: 키보드로 포커스 시에만 링 표시 — 링 색상도 시맨틱 토큰
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-normal focus-visible:ring-offset-2",
  // disabled
  "disabled:pointer-events-none disabled:opacity-50",
].join(" ");

// 최소 터치 크기 보장 (내용이 작아도 클릭 영역은 44px = spacing 11)
<button className="flex min-h-11 min-w-11 items-center justify-center">
  <XIcon className="size-5" />
</button>;
```

---

**최종 업데이트**: 2026년 7월 16일
