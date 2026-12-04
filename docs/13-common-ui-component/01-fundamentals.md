# 01 · 기초 & TypeScript 타입 패턴

> **시리즈:** [목차로 돌아가기 → 00-INDEX.md]
> **다음 파일:** 02-component-patterns.md
>
> **스택 기준**: React 19.2 (forwardRef 불필요) · Tailwind v4.3 (토큰은 `@itandsy/design-system/theme.css` 공급) · pnpm

---

## 1. 기초 세팅 — `cn()` 유틸 함수

### 왜 필요한가?

```tsx
// ❌ 지금 이렇게 하고 있다면
function Button({ className }) {
  return <button className={`bg-primary-normal px-4 py-2 ${className}`}>버튼</button>;
}

<Button className="px-8" />;
// 결과: "bg-primary-normal px-4 py-2 px-8"
//       ↑ px-4 랑 px-8 둘 다 있음!
//       Tailwind는 클래스 순서가 아니라 CSS 파일 내 정의 순서로 우선순위가 결정됨
//       → 어떤 게 적용될지 예측 불가 💥
```

### 설치? 필요 없습니다 — 라이브러리에서 import

구 스택에서는 `clsx` + `tailwind-merge`를 설치해서 `cn()`을 직접 구현했지만,
**신 스택에서는 `@itandsy/design-system`이 `cn()`을 export**합니다. 그냥 가져다 쓰세요.

```tsx
// ❌ shared 레이어에 cn을 재구현하지 마세요 (src/shared/utils/cn.util.ts 만들지 않음!)
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
export const cn = (...inputs) => twMerge(clsx(inputs));
// 💥 기본 twMerge는 DS 커스텀 토큰 유틸을 몰라서 "text-body1-normal-bold"와
//    "text-heading1-bold"를 같은 타이포 그룹으로 인식 못함 → 병합이 틀어짐

// ✅ 디자인 시스템의 cn — clsx + tailwind-merge 기반 + 토큰 병합 규칙 내장.
//    DS 컴포넌트가 쓰는 tailwind-variants(tv)와 동일한 twMergeConfig 공유
import { cn } from "@itandsy/design-system";

cn("text-body1-normal-bold", "text-heading1-bold");
// → "text-heading1-bold" (타이포 토큰끼리 정확히 교체됨)
```

### 사용 패턴 모음

```tsx
import { cn } from "@itandsy/design-system";

// ✅ 기본 병합 — px-4가 px-8로 교체됨
cn("px-4 py-2", "px-8");
// → "py-2 px-8"

// ✅ 조건부 클래스
cn("base-class", isActive && "active-class", isError && "error-class");

// ✅ 객체 형태
cn("base", { active: isActive, disabled: isDisabled });

// ✅ 배열 형태
cn(["base", "other"], "more");

// ✅ 컴포넌트에서 사용 — className은 항상 마지막에!
function Button({ className, disabled }) {
  return (
    <button
      className={cn(
        "rounded-mediumButton bg-primary-normal px-4 py-2 text-static-white", // 기본 스타일 (시맨틱 토큰)
        disabled && "cursor-not-allowed opacity-50", // 조건부
        className // 외부 오버라이드 — 항상 마지막!
      )}
    />
  );
}
```

> 💡 색상은 팔레트(`--color-global-*`)가 아니라 **시맨틱 토큰**(`bg-primary-normal`, `text-label-normal` 등)으로
> 소비하세요. `:root[data-theme]` 캐스케이드로 라이트/다크 자동 전환 — **`dark:` variant는 쓰지 않습니다.**

---

## 2. Variant 시스템 — tailwind-variants(`tv`) 패턴

### 왜 필요한가?

```tsx
// ❌ variant를 if/else로 처리하면
type ButtonProps = {
  variant?: string; // "primery" 오타쳐도 TypeScript가 모름!
  size?: string;
};

function Button({ variant, size }) {
  return (
    <button className={cn(
      "rounded-mediumButton font-medium",
      variant === "primary"  && "bg-primary-normal text-static-white",
      variant === "outline"  && "border border-line-normal-normal text-label-normal",
      variant === "danger"   && "bg-status-negative text-static-white",
      // variant가 늘어날수록 여기가 끝없이 길어짐 😩
      size === "sm" && "px-3 py-1 text-sm",
      size === "md" && "px-4 py-2 text-base",
      size === "lg" && "px-6 py-3 text-lg",
    )}>
  );
}
```

> 구 스택의 CVA(class-variance-authority) 대신 **tailwind-variants(`tv`)** 를 씁니다.
> `@itandsy/design-system`의 모든 컴포넌트도 tv 기반이라 패턴이 통일됩니다.

### 설치

```bash
pnpm add tailwind-variants
```

### 기본 사용법

```tsx
import { tv, type VariantProps } from "tailwind-variants";

/**
 * tv() 함수로 버튼의 variant 스타일을 정의합니다.
 *
 * tv({ base, variants, defaultVariants, compoundVariants })
 *
 * - base            : 모든 variant에 공통으로 적용될 클래스
 * - variants        : 각 variant별 클래스 (여러 축 가능: variant, size, ...)
 * - defaultVariants : prop을 넘기지 않았을 때 기본값
 * - compoundVariants: 여러 variant가 조합될 때 추가로 적용할 클래스
 *
 * CVA와 다른 점: base도 객체 안에 / tailwind-merge 내장(결과가 이미 충돌 해소된
 * 문자열) / slots(멀티 엘리먼트 스타일링) 지원 — Compound 컴포넌트에서 유용
 */
const buttonVariants = tv({
  // 기본 클래스 — 항상 적용 (색·radius는 시맨틱 토큰으로)
  base: "inline-flex items-center justify-center rounded-mediumButton font-medium transition-colors",
  variants: {
    /**
     * 버튼 스타일 종류 — primary(주요 액션) / secondary(보조) / outline(테두리만)
     * / ghost(배경 없이 hover만) / danger(삭제·위험) / link(링크처럼 보이는 버튼)
     */
    variant: {
      primary: "bg-primary-normal text-static-white hover:bg-primary-strong active:bg-primary-heavy",
      secondary: "bg-fill-normal text-label-normal hover:bg-fill-strong",
      outline: "border border-line-normal-normal bg-transparent text-label-neutral hover:bg-fill-alternative",
      ghost: "text-label-neutral hover:bg-fill-alternative",
      danger: "bg-status-negative text-static-white hover:opacity-90",
      link: "h-auto p-0 text-primary-normal underline-offset-4 hover:underline",
    },
    /**
     * 버튼 크기 — xs(태그·배지용) / sm(작은 버튼) / md(기본, 대부분 여기 사용)
     * / lg(CTA 등 큰 버튼) / icon(아이콘 전용 정사각형)
     */
    size: {
      xs: "h-6 px-2 text-xs",
      sm: "h-8 px-3 text-xs",
      md: "h-10 px-4 text-sm",
      lg: "h-12 px-6 text-base",
      icon: "h-10 w-10",
    },
    /** 전체 너비 여부 */
    fullWidth: {
      true: "w-full",
    },
  },

  /**
   * compoundVariants: 특정 variant 조합일 때만 적용할 클래스
   * (tv는 키 이름이 `class` — `className`도 허용)
   */
  compoundVariants: [
    {
      variant: "outline",
      // size가 sm 이하면 패딩 줄이기
      size: ["xs", "sm"],
      class: "px-2",
    },
  ],

  defaultVariants: {
    variant: "primary",
    size: "md",
  },
});

/**
 * VariantProps<typeof buttonVariants> 는 tv가 자동으로 만들어주는 타입.
 * 즉:
 *   variant?: "primary" | "secondary" | "outline" | "ghost" | "danger" | "link"
 *   size?:    "xs" | "sm" | "md" | "lg" | "icon"
 *   fullWidth?: boolean
 * 이 타입을 직접 쓸 필요 없이 자동 생성됨.
 */
type ButtonVariants = VariantProps<typeof buttonVariants>;

// 호출 시 className 오버라이드까지 한 번에 병합됨 (내장 tailwind-merge)
buttonVariants({ variant: "outline", size: "sm", className: "mt-2" });

// export해서 다른 컴포넌트에서도 buttonVariants 재활용 가능
export { buttonVariants };
export type { ButtonVariants };
```

> 💡 **Button은 직접 만들지 마세요.** `@itandsy/design-system`이 이미
> `Button variant="solid" intent="primary"` (정본) 및 `SolidPrimary` 등을 제공합니다.
> tv 패턴은 **라이브러리에 없는 프로젝트 고유 컴포넌트**를 만들 때 씁니다.

---

## 3. TypeScript 타입 패턴

### 3-1. HTML 속성 타입 상속

```tsx
// ❌ 이렇게 하면 button 속성 하나씩 다 적어야 함
type ButtonProps = {
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  // aria-label, id, form, name, value ... 다 적어야 함? 😩
};

// ✅ React가 이미 모든 HTML 속성 타입을 만들어놨음 — 그냥 상속
type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  // 여기엔 내가 추가한 커스텀 prop만
  variant?: "primary" | "danger";
  isLoading?: boolean;
};
```

### 자주 쓰는 HTML 속성 타입 모음

```ts
// 각 HTML 태그별 속성 타입

// 인터랙티브 요소
type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement>;
type InputProps = React.InputHTMLAttributes<HTMLInputElement>;
type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;
type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;
type FormProps = React.FormHTMLAttributes<HTMLFormElement>;
type AnchorProps = React.AnchorHTMLAttributes<HTMLAnchorElement>;

// 레이아웃 요소 (모든 HTML 공통 속성)
type DivProps = React.HTMLAttributes<HTMLDivElement>;
type SpanProps = React.HTMLAttributes<HTMLSpanElement>;
type SectionProps = React.HTMLAttributes<HTMLElement>;

// 미디어 요소
type ImgProps = React.ImgHTMLAttributes<HTMLImageElement>;
type VideoProps = React.VideoHTMLAttributes<HTMLVideoElement>;

// 팁: 모르는 태그는 React.[TagName]HTMLAttributes<HTML[TagName]Element> 패턴으로 유추
```

### 3-2. `ComponentPropsWithoutRef` vs `ComponentPropsWithRef`

```tsx
/**
 * ComponentPropsWithoutRef<T>: T 컴포넌트/태그의 props 타입 (ref 제외)
 *   — ref를 외부에 노출하고 싶지 않은 컴포넌트에서 사용
 * ComponentPropsWithRef<T>: ref 포함 — React 19에서는 ref가 일반 prop이므로
 *   ref까지 그대로 상속·전달하려면 이걸 사용
 *   (구 스택의 "forwardRef와 함께 쓸 때"라는 구분은 이제 의미 없음)
 */

// 다른 컴포넌트의 props를 상속받을 때 유용
import { Button } from "./Button";

// Button의 모든 props를 상속받는 IconButton
type IconButtonProps = React.ComponentPropsWithoutRef<typeof Button> & {
  icon: React.ReactNode;
};

function IconButton({ icon, children, ...props }: IconButtonProps) {
  return (
    <Button {...props}>
      {icon}
      {children}
    </Button>
  );
}

// HTML 태그에도 동일하게 사용 가능
type CustomDivProps = React.ComponentPropsWithoutRef<"div"> & {
  highlight?: boolean;
};
```

### 3-3. `Omit`으로 특정 prop 제거

```tsx
/**
 * 부모 타입에서 특정 prop을 제거하고 싶을 때 Omit 사용.
 * 충돌 방지, 타입 좁히기 등에 활용.
 */

// Input에서 size를 HTML 기본 타입 대신 내 타입으로 교체
type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> & {
  // HTML input의 size(숫자)를 제거하고 내 size(문자열)로 교체
  size?: "sm" | "md" | "lg";
  label?: string;
  error?: string;
};

// Polymorphic에서도 충돌 방지에 사용
type PolymorphicProps<T extends React.ElementType> = {
  as?: T;
} & Omit<React.ComponentPropsWithoutRef<T>, "as">; // 'as'가 이미 정의돼 있으므로 제거
```

### 3-4. 유용한 타입 유틸리티 모음

```ts
/**
 * 자주 쓰는 타입 유틸리티 모음
 */

// 특정 키를 필수로 만들기
type RequiredBy<T, K extends keyof T> = T & Required<Pick<T, K>>;

// 사용예: label이 필수인 Input
type LabeledInputProps = RequiredBy<InputProps, "label">;

// 특정 키만 옵셔널로 만들기
type PartialBy<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

// 사용예: id가 옵셔널인 버튼 (기본은 필수였다고 가정)
type OptionalIdButton = PartialBy<ButtonProps, "id">;

// children이 있는 컴포넌트 타입
type WithChildren<T = Record<string, never>> = T & {
  children: React.ReactNode;
};

// className이 있는 컴포넌트 타입
type WithClassName<T = Record<string, never>> = T & {
  className?: string;
};

// 스타일 관련 공통 props
type StyledProps = {
  className?: string;
  style?: React.CSSProperties;
};
```

---

## 4. Ref 전달 — React 19에서는 ref가 그냥 prop

### 4-1. 왜 ref 전달이 필요하고, 무엇이 달라졌나?

```tsx
// React Hook Form, 외부 라이브러리들은 내부적으로 ref를 사용함
import { useForm } from "react-hook-form";

const { register } = useForm();
// register() 반환 객체 안에 ref가 포함됨: { name, ref, onChange, onBlur }

// ❌ React 18까지: 일반 컴포넌트는 ref를 받지 못해서 forwardRef로 감싸야 했음
const Input = React.forwardRef(({ ...props }, ref) => {
  return <input ref={ref} {...props} />;
});
Input.displayName = "Input"; // DevTools 표시용 보일러플레이트까지 필요

// ✅ React 19: ref가 일반 prop — forwardRef 없이 그냥 받으면 끝
function Input({ ref, ...props }: React.ComponentPropsWithRef<"input">) {
  return <input ref={ref} {...props} />;
}

<Input {...register("email")} />;
// register()의 ref가 {...props} 스프레드에 실려 그대로 전달됨 → 폼 정상 동작 🎉
```

> 💡 기존 `forwardRef` 코드도 React 19에서 여전히 동작하지만 **deprecated**입니다.
> 새 코드는 ref를 일반 prop으로 받고, `displayName` 지정도 필요 없습니다
> (함수 이름이 그대로 DevTools에 표시됨).

### 4-2. React 19 기본 패턴 — 완성형 Input

```tsx
"use client"; // 이벤트 핸들러·ref를 다루는 폼 입력은 클라이언트 컴포넌트

import { useId } from "react";
import { cn } from "@itandsy/design-system";

/**
 * Input 컴포넌트 Props — ComponentPropsWithRef<"input">를 상속하므로
 * placeholder, disabled, type, onChange 그리고 ref까지 모든 input 속성 사용 가능.
 */
type InputProps = Omit<React.ComponentPropsWithRef<"input">, "size"> & {
  /** 입력 필드 위에 표시되는 레이블 텍스트 */
  label?: string;
  /** 에러 메시지 — status-negative 색으로 표시, aria-invalid도 자동 처리 */
  error?: string;
  /** 보조 안내 텍스트 — error가 없을 때 표시 */
  helperText?: string;
  /** 입력 필드 크기 */
  size?: "sm" | "md" | "lg";
};

/**
 * 폼에서 사용하는 기본 Input 컴포넌트.
 * React 19라서 forwardRef 없이도 React Hook Form 등 ref 기반 라이브러리와 완벽 호환.
 *
 * @example
 * // React Hook Form과 사용 — register()의 ref가 스프레드로 전달됨
 * const { register, formState: { errors } } = useForm();
 * <Input {...register("email")} error={errors.email?.message} label="이메일" />
 */
function Input({
  label,
  error,
  helperText,
  size = "md",
  className,
  id: externalId, // 외부에서 id를 넘길 수도 있음
  ...props // 나머지 input 속성 — React 19에서는 ref도 여기 포함되어 전달됨!
}: InputProps) {
  /**
   * useId(): 서버/클라이언트 양쪽에서 안정적으로 고유한 id를 생성하는 훅.
   * label의 htmlFor ↔ input의 id 연결에 필요. Math.random()/Date.now()는
   * SSR/CSR 불일치로 hydration 에러 발생 — useId는 App Router SSR에서도 안전.
   */
  const autoId = useId();
  const id = externalId ?? autoId; // 외부에서 id 넘기면 그걸 쓰고, 없으면 자동 생성

  const sizeClasses = {
    sm: "h-8  px-2 text-xs",
    md: "h-10 px-3 text-sm",
    lg: "h-12 px-4 text-base",
  };

  return (
    <div className="flex flex-col gap-1">
      {/* 레이블 — label prop이 있을 때만 렌더 */}
      {label && (
        <label
          htmlFor={id} // input의 id와 연결 — 클릭하면 input 포커스
          className="text-label1-normal-medium text-label-normal" // 타이포·색상 모두 시맨틱 토큰
        >
          {label}
          {/* 필수 입력 표시 */}
          {props.required && (
            <span className="ml-1 text-status-negative" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <input
        id={id}
        className={cn(
          // 기본 스타일 — 시맨틱 토큰이라 다크모드 자동 대응 (dark: 불필요)
          "w-full rounded-mediumInput border bg-background-normal-normal text-label-normal transition-colors outline-none",
          // 포커스 스타일
          "focus:ring-2 focus:ring-offset-0",
          // 사이즈별 스타일
          sizeClasses[size],
          // 에러 vs 정상 상태
          error
            ? "border-status-negative focus:ring-status-negative/20"
            : "border-line-normal-normal focus:border-primary-normal focus:ring-primary-normal/20",
          // disabled 스타일
          props.disabled && "cursor-not-allowed bg-fill-alternative text-label-disable",
          className
        )}
        // 접근성: aria-invalid는 에러를 스크린 리더에 알리고,
        // aria-describedby는 에러/헬퍼 텍스트와 input을 연결
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : helperText ? `${id}-helper` : undefined}
        {...props} // onChange, onBlur, placeholder, type, 그리고 ref까지 전달
      />

      {/* 에러 메시지 — error prop이 있을 때 표시 */}
      {error && (
        <p
          id={`${id}-error`}
          className="text-xs text-status-negative"
          role="alert" // 스크린 리더가 즉시 읽어줌
        >
          {error}
        </p>
      )}

      {/* 보조 텍스트 — error가 없을 때만 표시 */}
      {helperText && !error && (
        <p id={`${id}-helper`} className="text-xs text-label-alternative">
          {helperText}
        </p>
      )}
    </div>
  );
}

export { Input };
export type { InputProps };
```

> 💡 실무에서는 `@itandsy/design-system`의 `TextField`를 먼저 확인하세요.
> 라이브러리가 커버하지 못하는 요구사항일 때만 위 패턴으로 직접 만듭니다.

### 4-3. `useImperativeHandle` — ref 기능을 직접 정의

```tsx
"use client";

import { useImperativeHandle, useRef, useState } from "react";

/**
 * useImperativeHandle: 부모가 ref로 접근할 기능을 직접 정의하는 훅.
 * React 19에서도 그대로 존재 — ref를 prop으로 받아 넘기면 됨.
 * 언제 쓰나: 단순 DOM 접근이 아니라 특정 메서드를 노출하고 싶을 때,
 * 부모가 자식 컴포넌트의 내부 로직을 트리거해야 할 때.
 */

// 부모가 사용할 수 있는 메서드 타입 정의
type DialogHandle = {
  /** 다이얼로그 열기 */
  open: () => void;
  /** 다이얼로그 닫기 */
  close: () => void;
  /** 현재 열려있는지 여부 반환 */
  isOpen: () => boolean;
};

type DialogProps = {
  children: React.ReactNode;
  onClose?: () => void;
  /** React 19: 커스텀 핸들 타입의 ref도 일반 prop으로 선언 */
  ref?: React.Ref<DialogHandle>;
};

/**
 * 부모가 ref로 제어할 수 있는 Dialog 컴포넌트. (forwardRef 없음!)
 *
 * @example
 * const dialogRef = useRef<DialogHandle>(null);
 * <button onClick={() => dialogRef.current?.open()}>열기</button>
 * <Dialog ref={dialogRef}>내용</Dialog>
 */
function Dialog({ children, onClose, ref }: DialogProps) {
  const [isOpen, setIsOpen] = useState(false);

  // useImperativeHandle(ref, createHandle, deps)
  // ref: prop으로 받은 ref / createHandle: 노출할 메서드 객체를 반환하는 함수
  // deps: 의존성 배열 — 이 훅의 deps는 직접 관리
  useImperativeHandle(
    ref,
    () => ({
      open: () => setIsOpen(true),
      close: () => {
        setIsOpen(false);
        onClose?.();
      },
      isOpen: () => isOpen,
    }),
    [isOpen, onClose]
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-static-black/50">
      <div className="w-full max-w-md rounded-dialog bg-background-normal-normal p-6 shadow-strong">
        {children}
        <button onClick={() => setIsOpen(false)}>닫기</button>
      </div>
    </div>
  );
}

// 부모 컴포넌트에서 사용
function ParentPage() {
  const dialogRef = useRef<DialogHandle>(null);

  return (
    <>
      <button onClick={() => dialogRef.current?.open()}>다이얼로그 열기</button>
      <Dialog ref={dialogRef} onClose={() => console.log("닫힘")}>
        <p>다이얼로그 내용</p>
      </Dialog>
    </>
  );
}
```

> 💡 실전 다이얼로그는 `@itandsy/design-system`의 `Dialog`(Compound+Flat)를 import하세요.
> 위 예제는 useImperativeHandle **패턴 학습용**입니다.

---

**최종 업데이트**: 2026년 7월 16일
