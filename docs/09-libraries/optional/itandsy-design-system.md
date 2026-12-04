# @itandsy/design-system 가이드

📍 **위치**: [홈](../../00-README.md) > [라이브러리](../../09-libraries/) > [선택적 라이브러리](../optional/) > @itandsy/design-system

> 📌 **기본 포함**: 이 boilerplate에는 `@itandsy/design-system`이 기본 의존성으로 포함되어 있습니다.
> 사내 공통 디자인 시스템이 필요 없는 프로젝트에서만 제거를 검토하세요.

---

## 📋 목차

- [🎯 개요](#-개요)
- [📦 설치](#-설치)
- [🔌 배선 1 — globals.css (순서 고정)](#-배선-1--globalscss-순서-고정)
- [🔌 배선 2 — layout.tsx / Providers.tsx](#-배선-2--layouttsx--providerstsx)
- [🎨 토큰 사용법](#-토큰-사용법)
- [🌙 다크모드](#-다크모드)
- [🔘 Button 사용법](#-button-사용법)
- [🔔 토스트](#-토스트)
- [⌨️ TextField 사용법](#️-textfield-사용법)
- [📊 서브엔트리 — charts / editor](#-서브엔트리--charts--editor)
- [🔤 폰트](#-폰트)
- [💡 자주하는 실수](#-자주하는-실수)

---

## 🎯 개요

사내 공통 UI 컴포넌트 라이브러리(신버전)입니다. 구버전 `@itandsy/react-common`을 대체합니다.

| 항목        | 내용                                                             |
| ----------- | ---------------------------------------------------------------- |
| 스택        | React 19 + Tailwind v4 + **tailwind-variants(tv)** + Radix UI    |
| 다크모드    | `:root[data-theme]` CSS 변수 캐스케이드 — **제로 런타임**        |
| 엔트리      | 메인(`.`) + `./charts`(recharts 격리) + `./editor`(tiptap 격리)  |
| export 확인 | `node_modules/@itandsy/design-system/dist/index.d.ts`가 1차 소스 |

라이브러리에 있는 컴포넌트(Button, Dialog, TextField, BottomSheet 등)는 새로 만들지 말고 반드시 import해서 사용하세요.

---

## 📦 설치

### 기본: GitHub Packages 배포본

이 boilerplate의 기본 설정입니다. 비공개(restricted) 패키지라 기본 npmjs 레지스트리에는 없습니다.

```jsonc
// package.json — 버전 범위는 이 저장소의 package.json이 정본이다 (문서에 복사하지 않는다)
{
  "dependencies": {
    "@itandsy/design-system": "^0.x",
  },
}
```

- 프로젝트 `.npmrc`에는 registry 라인만 있습니다 (`@itandsy:registry=https://npm.pkg.github.com`). 이 파일은 **git에 추적됩니다**(무시 규칙 없음).
- **인증 토큰은 개인 `~/.npmrc`에** 넣습니다 (`//npm.pkg.github.com/:_authToken=<read:packages PAT>`). 프로젝트 `.npmrc`에 토큰을 넣으면 커밋 시 유출됩니다 — 절대 금지.
- CI는 `NODE_AUTH_TOKEN` 시크릿, Docker는 BuildKit secret으로 같은 인증을 공급합니다.

```bash
pnpm install
```

### 로컬 개발 모드 (디자인 시스템 자체를 수정할 때만, 임시)

DS를 고치면서 앱에서 바로 확인하려면 사이드 저장소를 형제 경로에 clone하고 `file:` 프로토콜로 **임시 전환**합니다.

```jsonc
// package.json — 작업 중에만. 커밋 전에 반드시 ^버전으로 복구!
{
  "dependencies": {
    "@itandsy/design-system": "file:../itandsy-design-system",
  },
}
```

> ⚠️ **file: 모드에서 디자인 시스템을 재빌드한 뒤에는 `pnpm install --force`가 필요합니다.**
> pnpm이 `file:` 의존성을 캐시하므로, `--force` 없이는 `dist` 변경분이 앱에 반영되지 않습니다.

작업이 끝나면 DS를 GitHub Packages에 새 버전으로 배포하고, 이 저장소의 의존성을 `^새버전`으로 올려서 커밋합니다 (file: 상태로 커밋하면 CI·팀원 설치가 깨집니다).

---

## 🔌 배선 1 — globals.css (순서 고정)

Tailwind v4는 CSS-first입니다(`tailwind.config` 없음). 토큰은 `theme.css`의 `@theme`이 공급하며, **레이어 선언 + import 순서가 고정**되어 있습니다. 실물: `src/app/globals.css`

```css
/* import보다 먼저 레이어 순서를 선언 — styles.css를 itandsy 레이어에 가둡니다 */
@layer theme, base, components, itandsy, utilities;

@import "tailwindcss";
/* theme.css: 디자인 토큰 @theme 원본 — 앱 빌드가 토큰 유틸(bg-primary-normal,
 * pt-webResponsive-top, text-body1-normal-bold 등)을 생성하는 공급원. */
@import "@itandsy/design-system/theme.css";
/* styles.css: 런타임 CSS 변수 + 컴포넌트 스타일(컴파일 산출물) — 항상 theme.css 뒤 + itandsy 레이어 격리 */
@import "@itandsy/design-system/styles.css" layer(itandsy);

/* xs(0~599px)는 theme.css 자동 생성분에 없어 손으로 선언합니다. */
@theme {
  --breakpoint-xs: 0px;
}
```

> 📌 **`layer(itandsy)` 격리 이유** — DS `styles.css`는 자체 완결 Tailwind 빌드라 베이스 유틸(`.flex-col` 등)까지 담고 있습니다. 그래서 **components 뒤**(DS 컴포넌트가 preflight에 밀리지 않음) · **utilities 앞**(앱의 `sm:`/`md:` 반응형이 DS 베이스 유틸을 이김)에 가둡니다. 레이어 순서 변경은 Turbopack 핫리로드가 잡지 못하므로 dev 서버를 재시작하세요.

```css
/* ❌ 잘못된 순서 — styles.css가 theme.css보다 앞이면 변수 우선순위가 깨집니다 */
@import "@itandsy/design-system/styles.css";
@import "@itandsy/design-system/theme.css";

/* ✅ 올바른 순서 — @layer 선언 → tailwindcss → theme.css → styles.css(layer(itandsy)) */
@layer theme, base, components, itandsy, utilities;

@import "tailwindcss";
@import "@itandsy/design-system/theme.css";
@import "@itandsy/design-system/styles.css" layer(itandsy);
```

> ⚠️ **`./preset` export는 Tailwind v3 앱 전용입니다.** 이 boilerplate(v4)에서는 절대 쓰지 마세요.
> preset의 시맨틱 컬러는 정적 hex로 박혀 있어 **다크모드에 반응하지 않습니다.** v4 앱은 `theme.css` @import가 정답입니다.

---

## 🔌 배선 2 — layout.tsx / Providers.tsx

이 boilerplate에는 이미 배선되어 있습니다. 실물: `src/app/layout.tsx`, `src/app/providers/Providers.tsx`

| 요소              | 위치                      | 역할                                                         |
| ----------------- | ------------------------- | ------------------------------------------------------------ |
| `<ThemeScript />` | `<head>` 안               | hydration 전에 저장된 모드를 `data-theme`으로 심어 FOUC 방지 |
| `<Toaster />`     | `Providers` 내부 **1회**  | 명령형 `toast`의 렌더 타깃 (`showToast`는 별칭)              |
| `<ThemeProvider>` | `providers/Providers.tsx` | `useTheme` 훅 컨텍스트 — **Provider 없이 훅 호출 시 에러**   |

```tsx
// src/app/layout.tsx (핵심만 발췌)
import { ThemeScript } from "@itandsy/design-system";

import { THEME_STORAGE_KEY } from "@/shared/config/theme";

import { Providers } from "@/app/providers/Providers";

const RootLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        {/* storageKey는 ThemeProvider와 같은 값이어야 합니다 */}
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

```tsx
// src/app/providers/Providers.tsx (핵심만 발췌)
"use client";

import { ThemeProvider, Toaster } from "@itandsy/design-system";

import { customThemeTokens, THEME_STORAGE_KEY } from "@/shared/config/theme";
import { QueryProvider } from "@/shared/lib";

export const Providers = ({ children }: { children: React.ReactNode }) => {
  return (
    <QueryProvider>
      <ThemeProvider customTokens={customThemeTokens} storageKey={THEME_STORAGE_KEY}>
        {children}
        <Toaster />
      </ThemeProvider>
    </QueryProvider>
  );
};
```

> 📌 **`storageKey`는 `ThemeScript`·`ThemeProvider`에 같은 값**을 넘겨야 FOUC 방지가 성립합니다.
> DS 기본 키(`itandsy-theme`)를 그대로 쓰면 같은 오리진(예: localhost:3000)의 다른 itandsy 앱과
> 저장된 모드를 공유하게 되므로, `src/shared/config/theme.ts`의 `THEME_STORAGE_KEY`처럼 프로젝트 고유 값을 씁니다.

---

## 🎨 토큰 사용법

`theme.css`가 공급하는 토큰 유틸을 사용합니다. 팔레트(`--color-global-*`)를 직접 참조하지 말고 항상 시맨틱 토큰으로 소비하세요(그래야 다크 전환이 따라옵니다).

| 분류        | 예시 유틸                                                             | 비고                                                |
| ----------- | --------------------------------------------------------------------- | --------------------------------------------------- |
| 컬러        | `bg-primary-normal`, `text-label-normal`, `border-line-normal-normal` | 시맨틱 alias만 사용                                 |
| 반응형 여백 | `pt-webResponsive-top`, `mx-webResponsive-margin`                     | **브레이크포인트 접두사 불필요** (변수가 자동 전환) |
| 타이포      | `text-body1-normal-bold`, `text-heading1-bold`                        | Pretendard 스케일                                   |
| radius      | `rounded-dialog`, `rounded-largeButton`                               |                                                     |
| elevation   | `shadow-normal`, `shadow-emphasize`                                   |                                                     |

```tsx
// ✅ 올바른 사용 — 시맨틱 토큰 + webResponsive (접두사 없이)
<section className="bg-background-normal-normal pt-webResponsive-top">
  <h1 className="text-heading1-bold text-label-normal">제목</h1>
</section>

// ❌ 잘못된 사용 — 팔레트 직접 참조, 임의 hex, 브레이크포인트 접두사
<section className="bg-[#ffffff] md:pt-webResponsive-top">
  <h1 className="text-global-gray-90">제목</h1>
</section>
```

클래스 병합은 디자인 시스템의 `cn`을 사용합니다.

```tsx
import { cn } from "@itandsy/design-system";

<div className={cn("rounded-dialog shadow-normal", isActive && "bg-primary-normal")} />;
```

---

## 🌙 다크모드

`:root[data-theme]` CSS 변수 캐스케이드로 동작합니다(리렌더 0, 제로 런타임).

```tsx
// ❌ 잘못된 사용 — dark: variant는 이 시스템에 존재하지 않습니다
<div className="bg-white dark:bg-gray-900" />

// ✅ 올바른 사용 — 시맨틱 토큰이 data-theme에 따라 자동 전환
<div className="bg-background-normal-normal" />
```

모드 전환은 `useTheme` 훅으로 합니다. **`ThemeProvider` 안에서만 호출 가능**합니다.

```tsx
"use client";

import { useTheme } from "@itandsy/design-system";

const ThemeToggle = () => {
  const { mode, toggleMode } = useTheme(); // setMode(mode)로 직접 지정도 가능
  return <Switch checked={mode === "dark"} onChange={toggleMode} />;
};
```

---

## 🔘 Button 사용법

정본(canonical)은 `Button` + `variant`/`intent` prop입니다. **children으로 라벨을 전달**합니다(구버전의 `label` prop 방식과 다릅니다).

```tsx
import { Button } from "@itandsy/design-system";

<Button variant="solid" intent="primary" size="large" onClick={handleSave}>
  저장
</Button>;
```

| prop        | 값                                                                                                                                          | 기본값      |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| `variant`   | `"solid"` \| `"outlined"` \| `"text"`                                                                                                       | `"solid"`   |
| `intent`    | `"primary"` \| `"secondary"` \| `"assistive"`                                                                                               | `"primary"` |
| `size`      | `"small"` \| `"medium"` \| `"large"`                                                                                                        | `"medium"`  |
| `disable`   | `boolean` — 비활성화. **이 프로젝트 규약은 `disable`로 통일** (DS 0.3.1은 표준 `disabled`도 호환 alias로 수용 — 둘 다 주면 `disabled` 우선) | `false`     |
| `fullWidth` | `boolean`                                                                                                                                   | `false`     |
| `asChild`   | 단일 child를 버튼 요소로 사용(링크 등)                                                                                                      | `false`     |

```tsx
// ✅ 올바른 사용
<Button variant="solid" intent="primary" onClick={handleSave}>저장</Button>
<Button variant="outlined" intent="assistive" disable={isLoading}>취소</Button>

// ❌ 프로젝트 규약 위반 — disabled는 DS 0.3.1에서 호환 alias로 동작하지만, 이 저장소는 disable로 통일
<Button variant="solid" disabled={isLoading}>저장</Button>

// ❌ 잘못된 사용 — label prop은 존재하지 않음 (children 방식)
<Button variant="solid" label="저장" />
```

구버전 패리티 export(`SolidPrimary`, `OutlinedPrimary`, `TextAssistive`, `IconNormal` 등)도 그대로 존재하므로 기존 코드 이식 시 사용할 수 있습니다.

```tsx
import { SolidPrimary } from "@itandsy/design-system";

<SolidPrimary onClick={handleSave}>저장</SolidPrimary>;
```

아이콘 버튼은 `IconButton` + `variant`(`normal`/`background`/`outlined`/`solid`/`floating`)가 정본입니다.

---

## 🔔 토스트

명령형 함수 `toast`를 사용합니다(`showToast`는 같은 함수의 별칭 — 이 저장소 규약은 `toast`로 통일). `<Toaster />`는 루트 레이아웃에 **1회만** 둡니다(이미 배선됨).

```tsx
import { toast } from "@itandsy/design-system";

// 기본
toast({ label: "저장되었습니다" });

// 아이콘 + 닫기 버튼(action: boolean) + 위치
toast({ label: "완료", icon: <CheckIcon />, action: true, position: "top-center" });
```

| prop       | 타입/값                         | 기본값                           |
| ---------- | ------------------------------- | -------------------------------- |
| `label`    | `ReactNode` — 본문 텍스트       | —                                |
| `icon`     | `ReactNode` — 라벨 앞 아이콘    | —                                |
| `action`   | `boolean` — 닫기 버튼 노출 여부 | `false`                          |
| `position` | `"bottom-right"` 등 6방향       | `"bottom-right"`                 |
| `duration` | 표시 시간(ms)                   | action 없으면 1400 / 있으면 4000 |

---

## ⌨️ TextField 사용법

`onChange`는 이벤트 객체가 아니라 **값(string)을 직접** 받습니다. 비활성화는 역시 `disable`입니다.

```tsx
import { TextField } from "@itandsy/design-system";

// ✅ 올바른 사용 — onChange는 (value: string) => void
<TextField label="이메일" value={email} onChange={setEmail} placeholder="이메일을 입력하세요" />

// 에러/비활성 상태
<TextField label="이메일" value={email} onChange={setEmail} negative="이메일 형식이 아닙니다" />
<TextField label="아이디" value={id} onChange={setId} disable />

// ❌ 잘못된 사용 — event 객체를 받지 않음
<TextField value={email} onChange={(e) => setEmail(e.target.value)} />
```

> 💡 React 19에서는 `ref`가 일반 prop이므로 `forwardRef` 래핑 없이 `<TextField ref={inputRef} />`처럼 그대로 전달합니다.

---

## 📊 서브엔트리 — charts / editor

무거운 의존성은 메인 엔트리에서 격리되어 있습니다. 사용할 때만 peer 의존성을 직접 설치하세요(optional peer).

| 서브엔트리                      | 컴포넌트                                               | 필요한 직접 설치                                |
| ------------------------------- | ------------------------------------------------------ | ----------------------------------------------- |
| `@itandsy/design-system/charts` | `BarGraph`, `LineGraph`, `PieChart`, `StackedBarGraph` | `pnpm add recharts`                             |
| `@itandsy/design-system/editor` | `AdminEdit`                                            | `pnpm add @tiptap/react @tiptap/starter-kit` 등 |

```tsx
import { BarGraph } from "@itandsy/design-system/charts";
import { AdminEdit } from "@itandsy/design-system/editor";
```

> ⚠️ `AdminEdit`은 메인 엔트리에 없습니다. `import { AdminEdit } from "@itandsy/design-system"`은 실패합니다.

---

## 🔤 폰트

라이브러리는 `@itandsy/design-system/fonts` export로 Pretendard·HancomMalangMalang `@font-face`를 제공합니다.

단, **이 boilerplate는 CLS(레이아웃 시프트) 방지를 위해 Pretendard를 `next/font/local`로 로드**하고 `--font-sans`를 오버라이드합니다. DS `fonts.css`를 함께 import하면 동일한 Pretendard가 이중 등록돼 preload한 사본이 버려지고, `font-display: swap` 로딩이 시스템 폰트 → Pretendard 교체로 레이아웃 시프트를 만들기 때문입니다. 실물: `src/app/fonts/index.ts`, `src/app/globals.css`

```tsx
// src/app/fonts/index.ts — 같은 폴더의 로컬 사본(woff2)을 직접 로드.
// next/font/local이 self-host와 preload, FOIT 방지를 처리한다.
import localFont from "next/font/local";

export const pretendard = localFont({
  src: "./PretendardVariable.woff2",
  display: "swap",
  variable: "--font-pretendard",
  weight: "45 920",
  style: "normal",
});
```

`src/app/layout.tsx`가 `pretendard.variable`을 `<html className>`에 적용하고, `globals.css`가 DS의 `--font-sans`를 이 변수로 흡수합니다.

```css
/* src/app/globals.css — 레이어 밖 :root라 DS의 @layer theme 선언보다 우선 */
:root {
  --font-sans: var(--font-pretendard), ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
}
```

---

## 💡 자주하는 실수

| ❌ 잘못된 사용                             | ✅ 올바른 사용                                                     | 설명                                                              |
| ------------------------------------------ | ------------------------------------------------------------------ | ----------------------------------------------------------------- |
| `<Button disabled />`                      | `<Button disable />`                                               | `disabled`는 호환 alias로 존재하나 프로젝트 규약은 `disable` 통일 |
| `<Button label="저장" />`                  | `<Button>저장</Button>`                                            | 신버전은 children 방식                                            |
| `dark:bg-gray-900`                         | `bg-background-normal-normal`                                      | `dark:` variant 없음 — data-theme 캐스케이드                      |
| v4 앱에서 `./preset` 사용                  | `theme.css` @import                                                | preset은 v3 전용, 정적 hex라 다크 미반응                          |
| `styles.css`를 `theme.css`보다 앞에 import | @layer 선언 → tailwindcss → theme.css → styles.css(layer(itandsy)) | 레이어 선언 + import 순서 고정                                    |
| `md:pt-webResponsive-top`                  | `pt-webResponsive-top`                                             | 변수가 뷰포트별 자동 전환, 접두사 불필요                          |
| Provider 밖에서 `useTheme()` 호출          | `ThemeProvider`로 감싼 트리 안에서 호출                            | 컨텍스트 필수                                                     |
| DS 재빌드 후 `pnpm install` (file: 모드)   | `pnpm install --force`                                             | `file:` 의존성 캐시 갱신 (로컬 개발 모드 한정)                    |
| `onChange={(e) => setV(e.target.value)}`   | `onChange={setV}`                                                  | TextField는 value 직접 전달                                       |
| 메인 엔트리에서 `AdminEdit` import         | `@itandsy/design-system/editor`에서 import                         | 서브엔트리 격리                                                   |

---

**관련 문서**:

- [라이브러리 가이드](../00-README.md)
- [주요 라이브러리](../주요-라이브러리.md)
- [Quick Start](../../01-onboarding/Quick-Start.md)
- [컴포넌트 구조](../../06-code-style/컴포넌트-구조.md)

**최종 업데이트**: 2026년 7월 16일
