# 05 · 실전 완성형 컴포넌트 예제

> **시리즈:** [목차로 돌아가기 → 00-INDEX.md](./00-INDEX.md)
> **이전 파일:** [04-animation-theme-perf.md](./04-animation-theme-perf.md) | **다음 파일:** [06-structure-summary.md](./06-structure-summary.md)
> **스택 기준:** Next.js 16 (App Router) · React 19.2 · Tailwind v4.3 · `@itandsy/design-system`

---

## 📋 목차

- [14. 실전 컴포넌트 예제](#14-실전-컴포넌트-예제)
  - [14-1. 완성형 Button](#14-1-완성형-button--ds-button--확장-래핑)
  - [14-2. 완성형 Toast](#14-2-완성형-toast--명령형-toast--toaster)
  - [14-3. 완성형 Tooltip](#14-3-완성형-tooltip--flat--compound-이중-표면)

---

## 14. 실전 컴포넌트 예제

> 💡 **대원칙:** `@itandsy/design-system`이 제공하는 컴포넌트(Button · Toast · Tooltip ·
> Dialog 등)는 **새로 만들지 않고 import**합니다. 이 문서는 ① DS 컴포넌트의 실전 사용법,
> ② DS에 없는 기능을 **래핑으로 확장**하는 패턴, ③ 완전 신규 컴포넌트를 만들 때의
> **tailwind-variants(tv) + React 19** 패턴을 다룹니다.
> 상세 매핑: [../09-libraries/optional/itandsy-design-system.md](../09-libraries/optional/itandsy-design-system.md)

| 구버전(react-boilerplate) 문서에서 하던 일 | 이 프로젝트에서의 답                            |
| ------------------------------------------ | ----------------------------------------------- |
| CVA로 Button을 밑바닥부터 구현             | DS `Button` import — 부족한 기능만 래핑 확장    |
| `React.forwardRef` + `displayName`         | React 19 — `ref`는 일반 prop, forwardRef 불필요 |
| Context 기반 ToastProvider 직접 구현       | DS 명령형 `toast()` + 루트 `<Toaster />` 1회    |
| Radix Tooltip을 직접 래핑                  | DS `Tooltip` (Flat + Compound 이중 표면)        |
| `cn()` 직접 제작 (clsx + tailwind-merge)   | DS의 `cn` export 사용                           |

### 14-1. 완성형 Button — DS Button + 확장 래핑

#### ✅ 1순위: 디자인 시스템 Button 그대로 사용

```tsx
import Link from "next/link";
import { Button, SolidPrimary } from "@itandsy/design-system";

// 기본 — variant(형태) × intent(색 의도) × size 조합이 정본 API
<Button>저장</Button>                                        {/* solid + primary + medium */}
<Button variant="outlined" intent="secondary">취소</Button>
<Button variant="text" intent="assistive" size="small">더보기</Button>

// ⚠️ 비활성화 prop은 disabled가 아니라 disable (DS API — 오타 아님)
<Button disable>저장</Button>

// 전체 너비 + 아이콘 슬롯
<Button fullWidth leftIcon={<PlusIcon />}>항목 추가</Button>

// asChild — Next.js Link에 버튼 스타일 위임 (경로는 ROUTES 상수 사용 권장)
<Button asChild>
  <Link href="/dashboard">대시보드</Link>
</Button>

// 피그마 패리티 preset — 피그마 Button/Solid/Primary 그대로
<SolidPrimary size="large">시작하기</SolidPrimary>

// Compound 표면도 제공 — 슬롯을 직접 제어하고 싶을 때
<Button.Root variant="outlined" intent="assistive">
  <Button.Icon><PlusIcon /></Button.Icon>
  <Button.Label>추가</Button.Label>
</Button.Root>
```

#### ✅ 확장 패턴: DS에 없는 `isLoading`은 래핑으로 추가

```tsx
// src/shared/ui/LoadingButton.tsx
// DS Button에는 isLoading이 없습니다 → 다시 만들지 말고 "감싸서" 확장합니다.
"use client";

import { Button, type ButtonProps } from "@itandsy/design-system";

export type LoadingButtonProps = ButtonProps & {
  /**
   * 로딩 상태. true이면 disable + 스피너 표시
   * @default false
   */
  isLoading?: boolean;
  /** 로딩 중 표시할 텍스트 @default children */
  loadingText?: string;
  /** React 19: ref는 일반 prop — forwardRef가 필요 없습니다 */
  ref?: React.Ref<HTMLButtonElement>;
};

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

/**
 * 공통 LoadingButton 컴포넌트.
 *
 * @example
 * // 기본
 * <LoadingButton isLoading={mutation.isPending} loadingText="저장 중...">저장</LoadingButton>
 *
 * @example
 * // DS Button의 모든 prop이 그대로 통과
 * <LoadingButton variant="outlined" intent="secondary" isLoading={isPending}>취소</LoadingButton>
 */
export function LoadingButton({
  isLoading = false,
  loadingText,
  disable,
  leftIcon,
  children,
  ref,
  ...props
}: LoadingButtonProps) {
  return (
    <Button
      ref={ref}
      disable={disable || isLoading}
      aria-busy={isLoading}
      leftIcon={isLoading ? <Spinner /> : leftIcon}
      {...props}
    >
      {isLoading ? (loadingText ?? children) : children}
    </Button>
  );
}
```

```tsx
// ❌ React 18 시절 보일러플레이트 — 이 프로젝트에서는 전부 불필요
const LoadingButton = React.forwardRef<HTMLButtonElement, LoadingButtonProps>((props, ref) => {
  /* … */
});
LoadingButton.displayName = "LoadingButton";

// ✅ React 19 — 함수 컴포넌트가 ref를 일반 prop으로 받음 (위 코드가 전부)
```

#### ✅ 완전 신규 컴포넌트: variant 관리는 tv (CVA 아님)

```bash
pnpm add tailwind-variants
```

```tsx
// src/shared/ui/Callout.tsx — DS에 대응물이 없는 신규 컴포넌트를 만들 때의 완성형
import { tv, type VariantProps } from "tailwind-variants";

// ─── Variant 정의 ──────────────────────────────────────────
const calloutVariants = tv({
  base: [
    // 레이아웃
    "flex items-start gap-2 p-4",
    // 토큰 유틸 — radius·타이포도 토큰으로 (다크모드 자동 대응)
    "rounded-dialog border text-body1-normal-regular",
  ],
  variants: {
    tone: {
      info: "border-line-normal-normal bg-background-normal-alternative text-label-neutral",
      positive: "border-status-positive bg-background-normal-normal text-status-positive",
      negative: "border-status-negative bg-background-normal-normal text-status-negative",
    },
  },
  defaultVariants: {
    tone: "info",
  },
});

export type CalloutProps = React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof calloutVariants>;

/**
 * 안내/경고 문구 블록.
 *
 * @example
 * <Callout tone="negative">삭제하면 되돌릴 수 없습니다.</Callout>
 */
export function Callout({ tone, className, ...props }: CalloutProps) {
  // tv는 tailwind-merge를 내장 — className 충돌은 자동 해소 (cn()으로 다시 감쌀 필요 없음)
  return <div role="note" className={calloutVariants({ tone, className })} {...props} />;
}
```

> 📌 variant 없이 클래스만 병합할 때는 `import { cn } from "@itandsy/design-system"`을
> 사용하세요. `clsx + tailwind-merge`로 `cn()`을 직접 만들지 않습니다.

### 14-2. 완성형 Toast — 명령형 `toast()` + `<Toaster />`

Context Provider를 직접 만들 필요가 없습니다. DS가 sonner 기반의 명령형 토스트 시스템을
제공하고, 컨테이너는 보일러플레이트 루트에 이미 마운트되어 있습니다.

```tsx
// src/app/providers/Providers.tsx (실물 발췌) — Toaster는 앱 루트에 1회만
<QueryProvider>
  <ThemeProvider customTokens={customThemeTokens}>
    {children}
    <Toaster />
  </ThemeProvider>
</QueryProvider>
```

```tsx
"use client";

import { toast } from "@itandsy/design-system";
import { LoadingButton } from "@/shared/ui";

function SavePage() {
  const handleSave = async () => {
    try {
      await saveData();
      toast({ label: "저장되었습니다!" }); // 기본: bottom-right, 1400ms 후 자동 닫힘
    } catch {
      // action: true → 닫기 버튼 노출 + duration 기본값이 4000ms로 늘어남 (조작 시간 확보)
      toast({ label: "저장에 실패했어요.", action: true });
    }
  };

  return <LoadingButton onClick={handleSave}>저장</LoadingButton>;
}
```

```tsx
// 옵션 모음 — 전부 명령형 호출 한 번으로 끝
toast({ label: "완료", position: "top-center" }); // 위치 (기본 "bottom-right")
toast({ label: "오프셋 지정", offset: { bottom: 100, right: 50 } });
toast({ label: "오래 보여주기", duration: 8000 }); // 표시 시간(ms)
toast({ label: "아이콘과 함께", icon: <CheckIcon /> });

// DS는 showToast도 export하지만 toast의 별칭일 뿐이다 — 이 저장소 규약은 toast로 통일한다
```

#### ✅ 실전 패턴: 도메인 헬퍼로 래핑

```tsx
// src/shared/lib/notify.tsx
// 성공/실패의 "모양"(닫기 버튼·지속시간·위치 정책)을 한곳에 고정합니다.
import { toast } from "@itandsy/design-system";

export const notify = {
  success: (label: React.ReactNode) => toast({ label }),
  error: (label: React.ReactNode) => toast({ label, action: true }),
};

// 사용하는 쪽 — 호출부가 통일되고, 정책 변경이 이 파일 하나로 모입니다
notify.success("저장되었습니다!");
notify.error("저장에 실패했어요.");
```

> 📌 `role="alert"`·스크린 리더 안내 같은 접근성 처리는 DS 내부에서 해결됩니다.
> Context + Compound로 알림 시스템을 직접 설계하는 패턴 자체는
> [02-component-patterns.md](./02-component-patterns.md)를 참고하세요 — 단, Toast에는
> 적용하지 않습니다(DS가 대체).

### 14-3. 완성형 Tooltip — Flat + Compound 이중 표면

DS `Tooltip`은 `@radix-ui/react-tooltip` 기반이라 hover/focus 표시, ESC 닫기,
`role="tooltip"` 연결까지 접근성이 내장되어 있습니다. Radix를 직접 설치할 필요가 없습니다.

```tsx
import { IconButton, Tooltip } from "@itandsy/design-system";

// ✅ Flat 표면 — content + children (children이 asChild로 그대로 트리거가 됩니다)
<Tooltip content="설정 페이지로 이동">
  <IconButton variant="normal" aria-label="설정">
    <SettingsIcon />
  </IconButton>
</Tooltip>

// 꼬리표(화살표) 방향·크기 — variant는 꼬리표가 붙는 쪽, 박스는 그 반대편에 뜹니다
<Tooltip content="아래쪽 화살표" variant="bottom" size="large">
  <button>?</button>
</Tooltip>

// 클릭으로 여닫기 — 재클릭·바깥 클릭·ESC로만 닫힘
<Tooltip content="클릭 토글" triggerMode="click">
  <button>i</button>
</Tooltip>

// ⚠️ hover 지연 prop의 철자는 delayDulation (구버전 패리티로 유지된 철자 — delayDuration 아님)
<Tooltip content="0.3초 후 표시" delayDulation={300}>
  <button>?</button>
</Tooltip>
```

```tsx
// ✅ Compound 표면 — 열림 상태·구성을 직접 제어하고 싶을 때
<Tooltip.Provider>
  <Tooltip.Root>
    <Tooltip.Trigger asChild>
      <button>?</button>
    </Tooltip.Trigger>
    <Tooltip.Content variant="top" size="large">
      도움말
    </Tooltip.Content>
  </Tooltip.Root>
</Tooltip.Provider>
```

> 💡 Flat 표면은 `withProvider`가 기본 `true`라 Provider 없이 단독으로도 동작합니다.
> 여러 툴팁의 지연 시간을 전역으로 통일하고 싶을 때만 상위에 `Tooltip.Provider`를 두세요.

---

**최종 업데이트**: 2026년 7월 16일
