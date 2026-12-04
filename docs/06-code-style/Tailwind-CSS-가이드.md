# Tailwind CSS 스타일 가이드

📍 **위치**: [홈](../00-README.md) > [코드 스타일](../06-code-style/) > Tailwind CSS 가이드

---

## 📋 목차

1. [토큰 공급 구조 (Tailwind v4 — CSS-first)](#토큰-공급-구조-tailwind-v4--css-first)
2. [클래스 순서 규칙](#클래스-순서-규칙)
3. [cn 유틸리티 활용](#cn-유틸리티-활용)
4. [조건부 스타일 패턴](#조건부-스타일-패턴)
5. [다크 모드 — dark: variant 금지](#다크-모드--dark-variant-금지)
6. [반응형 디자인 패턴 (Mobile First)](#반응형-디자인-패턴-mobile-first)
7. [className prop 전달 패턴](#classname-prop-전달-패턴)
8. [자주 사용하는 패턴](#자주-사용하는-패턴)

---

## 토큰 공급 구조 (Tailwind v4 — CSS-first)

Tailwind v4.3은 `tailwind.config` 파일이 없습니다. 토큰은 `globals.css`의 CSS import가 공급합니다. 실물 골격은 **import 3개 + 레이어 선언**입니다:

```css
/* src/app/globals.css */

/* ① 캐스케이드 레이어 순서를 먼저 확정 — DS를 components와 utilities 사이(itandsy)에 끼워 넣습니다 */
@layer theme, base, components, itandsy, utilities;

/* ② v4 유틸리티 엔진 + preflight */
@import "tailwindcss";
/* ③ DS 디자인 토큰(@theme) — 토큰 유틸(bg-primary-normal 등)을 생성하는 공급원 */
@import "@itandsy/design-system/theme.css";
/* ④ DS 런타임 CSS 변수(:root/@media) + 컴포넌트 스타일 — theme.css 뒤 + itandsy 레이어로 격리 */
@import "@itandsy/design-system/styles.css" layer(itandsy);

/* ⑤ xs(0~599px)는 DS theme.css의 자동 생성분에 없어 손으로 선언합니다 */
@theme {
  --breakpoint-xs: 0px;
}

/* ⑥ 레이어 밖 :root라 DS의 @layer theme 선언보다 우선 —
      DS가 참조하는 "Pretendard"를 next/font 사본으로 흡수합니다 */
:root {
  --font-sans: var(--font-pretendard), ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
}
```

| 줄                        | 왜 필요한가                                                                                                   |
| ------------------------- | ------------------------------------------------------------------------------------------------------------- |
| ① `@layer …`              | 레이어 순서는 **가장 먼저 등장한 선언**이 확정합니다. import보다 뒤에 두면 DS가 임의 위치에 들어갑니다        |
| ② `tailwindcss`           | 유틸리티 엔진 + preflight                                                                                     |
| ③ `theme.css`             | DS 토큰을 `@theme`로 등록 → 앱에서 토큰 유틸이 생성되고 IntelliSense가 붙습니다                               |
| ④ `styles.css`            | 토큰의 실제 값(`:root`/`@media`)과 DS 컴포넌트 스타일. `theme.css` 뒤여야 하고, `layer(itandsy)`로 격리합니다 |
| ⑤ `--breakpoint-xs`       | DS가 xs(0px)를 자동 생성하지 않아 앱에서 보충합니다                                                           |
| ⑥ `:root { --font-sans }` | DS가 참조하는 Pretendard를 `next/font/local` 사본으로 흡수합니다                                              |

> ⚠️ **`@itandsy/design-system/fonts.css`는 import하지 않습니다.** 글꼴은 `next/font/local`(`src/app/fonts`)만 씁니다.
> DS `fonts.css`를 함께 넣으면 동일한 Pretendard가 이중 등록되어 `next/font`가 preload한 사본이 버려지고,
> `font-display: swap`으로 늦게 뜬 사본이 레이아웃 시프트(CLS)를 만듭니다. 그래서 정본은 4-import가 아니라 **3-import**입니다.

### `layer(itandsy)` 격리 — 반응형이 실제로 동작하게 하는 장치

DS `styles.css`는 자체 완결 Tailwind 빌드라 컴포넌트 스타일뿐 아니라 **베이스 유틸(`.flex-col` 등)까지 담고 있습니다.** 격리 없이 그냥 import하면 이 베이스 유틸이 앱의 반응형 유틸과 같은 무게로 경쟁해, 나중에 선언된 쪽이 이기는 상황이 생깁니다. 그래서 `components`와 `utilities` 사이의 전용 레이어에 가둡니다:

- **`components` 뒤** — DS 컴포넌트 스타일이 preflight/베이스에 밀리지 않습니다.
- **`utilities` 앞** — 앱에서 쓴 `sm:` / `md:` 반응형 유틸이 DS 베이스 유틸을 항상 이깁니다. (`flex-col md:flex-row`가 md에서 실제로 가로 정렬로 바뀌는 이유)

```css
/* ✅ 격리 — 앱의 md:flex-row가 DS의 .flex-col을 이김 */
@layer theme, base, components, itandsy, utilities;
@import "@itandsy/design-system/styles.css" layer(itandsy);

/* ❌ 격리 없음 — DS 베이스 유틸이 앱 반응형 유틸과 같은 층에서 경쟁 */
@import "@itandsy/design-system/styles.css";
```

> ⚠️ **레이어 순서를 바꾸면 dev 서버를 재시작해야 합니다.** Turbopack의 CSS 핫리로드는 `@layer` 선언 순서 변경을 잡지 못해, 파일은 고쳤는데 브라우저에는 이전 순서가 남아 있는 상태가 됩니다.

이 import만으로 아래 토큰 유틸이 전부 생성됩니다:

| 분류           | 예시 유틸                                                                                                                    |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 시맨틱 컬러    | `bg-primary-normal`, `bg-background-normal-normal`, `text-label-normal`, `text-status-negative`, `border-line-normal-normal` |
| 반응형 spacing | `pt-webResponsive-top`, `mx-webResponsive-margin`, `gap-x-webResponsive-gutter-horizontal`                                   |
| 타이포그래피   | `text-body1-normal-bold`, `text-heading1-bold`, `text-label1-normal-medium`                                                  |
| radius         | `rounded-dialog`, `rounded-largeButton`, `rounded-toast`                                                                     |
| elevation      | `shadow-normal`, `shadow-emphasize`, `shadow-strong`                                                                         |

색상은 항상 **시맨틱 토큰**으로 소비합니다. 팔레트(`--color-global-*`)나 Tailwind 기본 팔레트를 직접 쓰면 다크 모드 전환이 따라오지 않습니다:

```tsx
// ✅ 시맨틱 토큰 — 다크 모드 전환이 자동으로 따라옴
<div className="bg-background-normal-normal text-label-normal">

// ❌ 하드코딩 팔레트 — 다크 모드에서 깨짐
<div className="bg-white text-gray-900">
```

---

## 클래스 순서 규칙

일관된 클래스 순서를 유지하여 가독성을 높입니다. `prettier-plugin-tailwindcss`가 자동 정렬합니다 — v4는 config 파일이 없으므로 `.prettierrc.json`에 `tailwindStylesheet: "./src/app/globals.css"`(토큰 인식)와 `tailwindFunctions: ["cn", "tv"]`가 설정되어 있습니다.

```tsx
// 권장 순서: 레이아웃 → 크기 → 간격 → 타이포그래피 → 색상 → 효과 → 상태 → 반응형
<div
  className={cn(
    // 1. 레이아웃 (display, position, flex/grid)
    "flex items-center justify-between",
    "relative",

    // 2. 크기 (width, height)
    "h-12 w-full",

    // 3. 간격 (padding, margin, gap)
    "gap-2 px-4 py-2",

    // 4. 타이포그래피 (DS 타이포 토큰)
    "text-label1-normal-medium",

    // 5. 색상 (배경, 텍스트, 테두리 — 시맨틱 토큰만)
    "border border-line-normal-normal bg-background-normal-normal text-label-normal",

    // 6. 효과 (shadow, radius)
    "rounded-dialog shadow-normal",

    // 7. 상태 (hover, focus, disabled)
    "hover:bg-fill-normal focus:ring-2 focus:ring-primary-normal",

    // 8. 반응형 (sm:600 / md:992 / lg:1200)
    "md:w-auto md:px-6",
  )}
>
```

다크 모드 카테고리는 없습니다 — 이 프로젝트는 `dark:` variant를 쓰지 않기 때문입니다 (아래 [다크 모드](#다크-모드--dark-variant-금지) 참고).

---

## cn 유틸리티 활용

`cn`은 직접 구현하지 않고 `@itandsy/design-system`에서 import합니다. clsx로 조건부 클래스를 합치고 tailwind-merge로 충돌을 해소하며, DS 내부의 `tv`(tailwind-variants)와 동일한 twMergeConfig를 공유하므로 DS 커스텀 토큰의 병합 규칙이 일치합니다.

```typescript
// ✅ DS의 cn 사용
import { cn } from "@itandsy/design-system";

cn("px-4 py-2", isActive && "bg-primary-normal", className);
// → 충돌(px-4 vs px-6 등)이 해소된 문자열 반환

// ❌ clsx + twMerge 직접 구현 — 기본 twMerge는 DS 커스텀 토큰
// (타이포 text-body1-*, 시맨틱 컬러 등)의 충돌 그룹을 몰라 병합이 어긋납니다
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

---

## 조건부 스타일 패턴

```tsx
// ✅ cn 유틸리티로 조건부 클래스 적용
<button
  className={cn(
    "rounded-largeButton px-4 py-2 text-label1-normal-medium transition-colors",
    // 조건부 스타일 (시맨틱 토큰)
    variant === "primary" && "bg-primary-normal text-static-white hover:bg-primary-strong",
    variant === "secondary" && "bg-fill-normal text-label-normal hover:bg-fill-strong",
    variant === "ghost" && "bg-transparent hover:bg-fill-normal",
    // disabled 상태
    disabled && "cursor-not-allowed text-label-disable",
    // 외부에서 전달받은 className 병합
    className
  )}
>
  {children}
</button>;

// ✅ variants 패턴 — CVA가 아니라 tailwind-variants(tv)를 사용합니다
// (DS 컴포넌트도 tv 기반. 앱에서 필요하면 pnpm add tailwind-variants)
import { tv } from "tailwind-variants";

const buttonVariants = tv({
  base: "rounded-largeButton transition-colors",
  variants: {
    variant: {
      primary: "bg-primary-normal text-static-white hover:bg-primary-strong",
      secondary: "bg-fill-normal text-label-normal hover:bg-fill-strong",
      destructive: "bg-status-negative text-static-white",
    },
    size: {
      sm: "h-8 px-3 text-label1-normal-medium",
      md: "h-10 px-4 text-body1-normal-medium",
      lg: "h-12 px-6 text-body1-normal-bold",
    },
  },
  defaultVariants: { variant: "primary", size: "md" },
});

// 사용
<button className={buttonVariants({ variant: "secondary", size: "lg" })} />;
```

단, 버튼처럼 **DS에 이미 있는 컴포넌트는 새로 만들지 않고 import**합니다. tv 패턴은 DS에 없는 커스텀 UI에만 사용하세요.

---

## 다크 모드 — dark: variant 금지

다크 모드는 `:root[data-theme]` CSS 변수 캐스케이드로 동작합니다 (제로 런타임). 시맨틱 토큰을 쓰면 동일한 클래스가 라이트/다크에서 자동 전환되므로 `dark:` variant를 쓸 이유가 없고, 이 프로젝트에는 `dark:` variant 배선 자체가 없어 동작하지도 않습니다.

```tsx
// ✅ 시맨틱 토큰만 사용 — data-theme="dark"에서 값이 자동으로 바뀜
<div className="bg-background-normal-normal text-label-normal">

// ❌ dark: variant — 이 프로젝트에서 동작하지 않음
<div className="bg-white dark:bg-gray-800">
```

테마 전환은 DS의 `ThemeProvider`(모드 상태)와 `ThemeScript`(hydration 전 `<html data-theme>` 스탬프 — FOUC 방지)가 담당합니다. 실물은 `src/app/layout.tsx` / `src/app/providers/Providers.tsx`를 참고하세요.

---

## 반응형 디자인 패턴 (Mobile First)

```tsx
// ✅ Mobile First - 기본값은 모바일, 큰 화면에서 오버라이드
<div className="flex flex-col gap-4 px-4 md:flex-row md:gap-8 md:px-8 lg:px-16">

// 브레이크포인트 (DS 커스텀 — Tailwind 기본값과 다릅니다!)
// xs: 0px / sm: 600px / md: 992px / lg: 1200px / detail-desktop: 1366px
```

### webResponsive spacing 토큰 — 접두사 불필요

페이지 상하/좌우 여백과 거터는 브레이크포인트 접두사 대신 DS 반응형 토큰을 사용합니다. 토큰 밑의 CSS 변수가 `@media`로 재정의되므로 뷰포트에 따라 값이 자동으로 변합니다:

```tsx
// ✅ webResponsive 토큰 — sm:/md:/lg: 접두사 없이 자동 반응형
<section className="mx-webResponsive-margin pb-webResponsive-bottom pt-webResponsive-top">
<div className="grid gap-x-webResponsive-gutter-horizontal gap-y-webResponsive-gutter-vertical">

// ❌ 손으로 계산한 반응형 여백 — 토큰이 있는 자리에는 쓰지 않습니다
<section className="mx-4 pt-8 md:mx-8 md:pt-12 lg:mx-16 lg:pt-16">
```

---

## className prop 전달 패턴

```tsx
import { cn } from "@itandsy/design-system";

// 컴포넌트에서 외부 className을 받아 병합
type CardProps = {
  children: React.ReactNode;
  className?: string;
};

const Card = ({ children, className }: CardProps) => {
  return (
    <div
      className={cn(
        // 기본 스타일 (항상 적용)
        "rounded-dialog border border-line-normal-normal bg-background-normal-normal p-4 shadow-normal",
        // 외부에서 전달받은 클래스 (오버라이드 가능)
        className
      )}
    >
      {children}
    </div>
  );
};

// 사용
<Card className="p-6 shadow-strong">내용</Card>; // p-4가 p-6으로 오버라이드됨
```

---

## 자주 사용하는 패턴

```tsx
// 1. 페이지 컨테이너 (DS 반응형 여백 토큰)
<div className="mx-auto max-w-7xl px-webResponsive-content-horizon-margin">

// 2. Flexbox 센터링
<div className="flex items-center justify-center">

// 3. 절대 중앙 배치
<div className="absolute inset-0 flex items-center justify-center">

// 4. Grid 레이아웃 (DS 거터 토큰)
<div className="grid grid-cols-1 gap-x-webResponsive-gutter-horizontal gap-y-webResponsive-gutter-vertical sm:grid-cols-2 lg:grid-cols-3">

// 5. 텍스트 말줄임
<p className="truncate">        // 한 줄 말줄임
<p className="line-clamp-2">    // 두 줄 말줄임

// 6. 스크롤 컨테이너
<div className="max-h-96 overflow-y-auto">

// 7. 호버 효과
<button className="transition-colors hover:bg-fill-normal">

// 8. 포커스 링
<input className="focus:outline-none focus:ring-2 focus:ring-primary-normal focus:ring-offset-2">
```

---

**관련 문서**:

- [컴포넌트 구조](./컴포넌트-구조.md)
- [@itandsy/design-system 가이드](../09-libraries/optional/itandsy-design-system.md)

**최종 업데이트**: 2026년 8월 5일
