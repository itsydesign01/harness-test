# 02 · 컴포넌트 패턴 — Compound / asChild / Polymorphic

> **시리즈:** [목차로 돌아가기 → 00-INDEX.md]
> **이전 파일:** 01-fundamentals.md | **다음 파일:** 03-responsive-a11y.md

---

> 📌 **먼저 확인하세요**: `@itandsy/design-system`에 이미 있는 컴포넌트(`Dialog`, `BottomSheet`, `Tabs`, `DropdownMenu`, `Tooltip`, `SelectBox` 등)는 새로 만들지 말고 반드시 import합니다. 이 문서의 패턴은 **라이브러리에 없는 프로젝트 전용 컴포넌트**를 만들 때 적용하세요. variant 도구는 CVA가 아니라 **tailwind-variants(`tv`)**, 클래스 병합은 `@itandsy/design-system`의 **`cn`** 을 사용합니다.
>
> ```bash
> # 앱에서 tv/Slot을 직접 쓰려면 앱 의존성으로 설치 (DS 내부 의존성에 기대지 말 것)
> pnpm add tailwind-variants @radix-ui/react-slot
> ```

## 5. Compound Pattern — 복합 컴포넌트

### 왜 필요한가?

```tsx
// ❌ props로만 제어하면 — 요구사항이 늘수록 props가 폭발
<Modal
  isOpen={isOpen}
  title="확인"
  description="정말 삭제할까요?"
  confirmText="삭제"
  cancelText="취소"
  onConfirm={handleDelete}
  onCancel={handleClose}
  footerAlign="right"
  showCloseButton={true}
  titleIcon={<TrashIcon />}
  // 요구사항이 생길 때마다 prop 추가... 😩
/>;

// ✅ Compound Pattern — 직접 조립
import { Button } from "@itandsy/design-system";

<Modal isOpen={isOpen} onClose={handleClose}>
  <Modal.Header>확인</Modal.Header>
  <Modal.Body>정말 삭제할까요?</Modal.Body>
  <Modal.Footer>
    <Button variant="outlined" intent="assistive" onClick={handleClose}>
      취소
    </Button>
    <Button variant="solid" intent="primary" onClick={handleDelete}>
      삭제
    </Button>
  </Modal.Footer>
</Modal>;
// 버튼 3개 넣고 싶으면? 그냥 넣으면 됨. prop 추가 필요 없음 ✅
```

### 구현 방법

```tsx
"use client"; // Context + 이벤트 핸들러를 쓰므로 클라이언트 컴포넌트

import { createContext, useContext, type ReactNode } from "react";
import { cn } from "@itandsy/design-system";

// ── 1. Context 정의 — 서브 컴포넌트들이 공유할 상태 ──────────────────

/** onClose만 공유 — 서브 컴포넌트가 onClose를 prop 없이 사용 가능하게 */
type ModalContextValue = {
  /** 모달 닫기 함수 — Header의 X 버튼 등에서 사용 */
  onClose: () => void;
};

/** Modal Context. null로 초기화 — useModal 훅에서 null 체크 후 사용 */
const ModalContext = createContext<ModalContextValue | null>(null);

/** Modal Context를 꺼내는 커스텀 훅. @throws Modal 컴포넌트 외부에서 사용 시 명확한 에러 */
function useModal(): ModalContextValue {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error("useModal은 <Modal> 컴포넌트 안에서만 사용할 수 있습니다.");
  }
  return context;
}

// ── 2. Root 컴포넌트 — Context Provider + 오버레이 ────────────────────

type ModalRootProps = {
  /** 모달 표시 여부 */
  isOpen: boolean;
  /** 모달 닫기 핸들러 (오버레이 클릭, X 버튼 클릭 시 호출) */
  onClose: () => void;
  /** 모달 내부 콘텐츠 */
  children: ReactNode;
  /** 오버레이 클릭 시 닫힘 여부 @default true */
  closeOnOverlayClick?: boolean;
  /** 최대 너비 CSS 클래스 @default "max-w-webResponsive-dialog-max-width" — 뷰포트에 따라 360→400→480→560px 자동 */
  maxWidth?: string;
};

/** Modal Root — Context Provider 담당. isOpen이 false이면 아무것도 렌더링하지 않음. */
function ModalRoot({
  isOpen,
  onClose,
  children,
  closeOnOverlayClick = true,
  maxWidth = "max-w-webResponsive-dialog-max-width",
}: ModalRootProps) {
  // isOpen이 false면 렌더링 자체를 안 함 → DOM에 없음 → 불필요한 이벤트 리스너 없음
  if (!isOpen) return null;

  return (
    // Context Provider로 자식들이 onClose에 접근 가능하게
    <ModalContext.Provider value={{ onClose }}>
      {/* 오버레이 — bg-material-dimmer: DS 딤 토큰, 라이트/다크 자동 대응 (dark: 금지) */}
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-material-dimmer p-4"
        onClick={closeOnOverlayClick ? onClose : undefined}
        // 접근성: 오버레이는 버튼이 아니므로 role 없음. 키보드로 접근 안 되게
        aria-hidden="true"
      >
        {/*
          모달 박스 — 토큰: rounded-dialog / bg-background-normal-normal / shadow-strong
          - stopPropagation: 박스 클릭이 오버레이 클릭으로 전파되는 것 방지
          - role="dialog" + aria-modal: 스크린 리더에 다이얼로그임을 알림
        */}
        <div
          className={cn("w-full rounded-dialog bg-background-normal-normal shadow-strong", maxWidth)}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
        >
          {children}
        </div>
      </div>
    </ModalContext.Provider>
  );
}

// ── 3. 서브 컴포넌트들 ─────────────────────────────────────────────────

type ModalHeaderProps = {
  children: ReactNode;
  /** 닫기(X) 버튼 표시 여부 @default true */
  showClose?: boolean;
  className?: string;
};

/** Modal 헤더 — 제목 + X 버튼. onClose를 Context에서 가져오므로 prop으로 넘길 필요 없음. */
function ModalHeader({ children, showClose = true, className }: ModalHeaderProps) {
  const { onClose } = useModal(); // Context에서 onClose 꺼냄

  return (
    <div className={cn("flex items-center justify-between border-b border-line-normal-normal p-6", className)}>
      <h2 className="text-heading4-bold text-label-normal" id="modal-title">
        {children}
      </h2>
      {showClose && (
        <button
          onClick={onClose}
          className="rounded-interaction p-1 text-label-assistive transition-colors hover:bg-fill-normal hover:text-label-neutral"
          aria-label="닫기" // 스크린 리더용 레이블
          type="button"
        >
          {/* X 아이콘 (SVG) */}
          <svg className="size-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
}

type ModalBodyProps = {
  children: ReactNode;
  className?: string;
};

/** Modal 본문 영역 */
function ModalBody({ children, className }: ModalBodyProps) {
  return <div className={cn("p-6 text-body1-normal-regular text-label-neutral", className)}>{children}</div>;
}

type ModalFooterProps = {
  children: ReactNode;
  /** 버튼 정렬 방향 @default "right" */
  align?: "left" | "center" | "right" | "between";
  className?: string;
};

/** Modal 하단 액션 영역 — 버튼들을 배치하는 공간 */
function ModalFooter({ children, align = "right", className }: ModalFooterProps) {
  const alignClasses = {
    left: "justify-start",
    center: "justify-center",
    right: "justify-end",
    between: "justify-between",
  };

  return (
    <div className={cn("flex gap-2 border-t border-line-normal-normal p-6", alignClasses[align], className)}>
      {children}
    </div>
  );
}

// ── 4. 하나로 묶기 (Object.assign으로 네임스페이스 구성) ──────────────

/** Modal 컴포넌트 — Compound Pattern으로 구성되어 유연하게 조합 가능. */
const Modal = Object.assign(ModalRoot, {
  Header: ModalHeader,
  Body: ModalBody,
  Footer: ModalFooter,
});

export { Modal };
```

> 💡 **다크모드는 공짜입니다.** `bg-background-normal-normal`, `text-label-normal` 같은 시맨틱 토큰은 `:root[data-theme]` 캐스케이드로 라이트/다크가 자동 전환됩니다. `dark:` variant는 이 프로젝트에서 **금지**입니다.
>
> 💡 **메모이제이션은 컴파일러가 합니다.** React Compiler가 켜져 있으므로 `React.memo`/`useMemo`/`useCallback`을 손으로 넣지 않습니다. 대신 Context value처럼 **컴파일러가 손대지 못하는 경계**(Provider에 넘기는 객체)는 구조 자체를 단순하게 유지하세요.

### Compound Pattern 활용 예시 — Tabs

> 📌 실제 탭 UI는 DS의 `Tabs`(`Category/Tabs`)를 import하세요. 아래는 패턴 학습용 구현입니다.

```tsx
"use client";

/**
 * Tabs 컴포넌트 — Compound Pattern 활용
 *
 * 사용법:
 * <Tabs defaultValue="tab1">
 *   <Tabs.List>
 *     <Tabs.Tab value="tab1">첫 번째</Tabs.Tab>
 *   </Tabs.List>
 *   <Tabs.Panel value="tab1">첫 번째 내용</Tabs.Panel>
 * </Tabs>
 */
import { createContext, useContext, useState, type ReactNode } from "react";
import { cn } from "@itandsy/design-system";

type TabsContextValue = {
  activeValue: string;
  setActiveValue: (value: string) => void;
};

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabs() {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error("Tabs 컴포넌트 안에서만 사용 가능");
  return ctx;
}

// Root
function TabsRoot({
  children,
  defaultValue,
  value: controlledValue, // 외부에서 제어할 때
  onValueChange, // 외부 제어 콜백
}: {
  children: ReactNode;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
}) {
  // 비제어(내부 상태) 모드와 제어(외부 상태) 모드 둘 다 지원
  const [internalValue, setInternalValue] = useState(defaultValue ?? "");

  const activeValue = controlledValue ?? internalValue;
  const setActiveValue = (val: string) => {
    setInternalValue(val);
    onValueChange?.(val);
  };

  return (
    <TabsContext.Provider value={{ activeValue, setActiveValue }}>
      <div>{children}</div>
    </TabsContext.Provider>
  );
}

// 탭 버튼 목록
function TabsList({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div role="tablist" className={cn("flex border-b border-line-normal-normal", className)}>
      {children}
    </div>
  );
}

// 개별 탭 버튼
function TabsTab({ value, children, disabled }: { value: string; children: ReactNode; disabled?: boolean }) {
  const { activeValue, setActiveValue } = useTabs();
  const isActive = activeValue === value;

  return (
    <button
      role="tab"
      aria-selected={isActive} // 현재 선택됨 여부
      aria-controls={`panel-${value}`} // 연결된 패널 id
      id={`tab-${value}`}
      disabled={disabled}
      onClick={() => setActiveValue(value)}
      className={cn(
        "-mb-px border-b-2 px-4 py-2 text-label1-normal-medium transition-colors",
        isActive
          ? "border-primary-normal text-primary-normal"
          : "border-transparent text-label-alternative hover:border-line-normal-strong hover:text-label-neutral",
        disabled && "cursor-not-allowed text-label-disable"
      )}
    >
      {children}
    </button>
  );
}

// 탭 패널 (내용 영역)
function TabsPanel({ value, children, className }: { value: string; children: ReactNode; className?: string }) {
  const { activeValue } = useTabs();
  const isActive = activeValue === value;

  return (
    <div
      role="tabpanel"
      id={`panel-${value}`}
      aria-labelledby={`tab-${value}`}
      // 숨길 때 display:none 대신 hidden prop 사용 → 접근성 유지
      hidden={!isActive}
      className={cn("py-4", !isActive && "hidden", className)}
    >
      {children}
    </div>
  );
}

const Tabs = Object.assign(TabsRoot, {
  List: TabsList,
  Tab: TabsTab,
  Panel: TabsPanel,
});

export { Tabs };
```

---

## 6. asChild 패턴 — 렌더링 위임

### 왜 필요한가?

```tsx
// ❌ 문제: Button 스타일을 Next.js Link에 입히고 싶은데
import Link from "next/link";

// 방법 1: button 안에 a 태그 → HTML 시맨틱 오류!
<Button><Link href="/">홈</Link></Button>
// 결과: <button><a href="/">홈</a></button>  ← 표준 위반

// 방법 2: Link에 className 직접 복붙
<Link href="/" className="bg-primary-normal px-4 py-2 rounded-mediumButton ...">홈</Link>
// Button 스타일 바뀌면 여기도 수동 수정해야 함 😩

// ✅ asChild: Button 스타일을 Link에 위임
<Button asChild>
  <Link href="/">홈</Link>
</Button>
// 결과: <a href="/" class="bg-primary-normal px-4 py-2 ...">홈</a>
// button 태그 사라지고 Link의 a 태그가 모든 스타일 가져감 ✅
```

### Slot 직접 구현 (Radix 없이)

```tsx
/**
 * Slot 컴포넌트 직접 구현 — @radix-ui/react-slot과 동일한 동작.
 * 원리: children이 유효한 엘리먼트면 Slot의 props를 merge해서 children을 렌더링, 아니면 그냥 렌더링.
 *
 * React 19 참고: ref가 일반 prop이므로 children.props에 실려 함께 merge된다.
 * 구버전처럼 forwardRef/element.ref를 따로 다룰 필요가 없음.
 */
import React from "react";
import { cn } from "@itandsy/design-system";

type SlotProps = {
  children?: React.ReactNode;
  [key: string]: unknown;
};

function Slot({ children, ...slotProps }: SlotProps) {
  if (React.isValidElement(children)) {
    // 자식 컴포넌트에 Slot의 props를 merge
    return React.cloneElement(children, {
      ...slotProps,
      ...(children.props as object),
      // className은 cn()으로 merge
      className: cn(
        (slotProps as { className?: string }).className,
        (children.props as { className?: string }).className
      ),
    });
  }
  return <>{children}</>;
}

// 또는 Radix 라이브러리 사용 (권장)
// pnpm add @radix-ui/react-slot
import { Slot } from "@radix-ui/react-slot";
```

### Button에 asChild 적용

```tsx
import { Slot } from "@radix-ui/react-slot";
import { tv, type VariantProps } from "tailwind-variants";

const buttonVariants = tv({
  base: [
    "inline-flex items-center justify-center rounded-mediumButton transition-colors",
    "focus-visible:ring-2 focus-visible:ring-primary-normal focus-visible:outline-none",
    "disabled:pointer-events-none disabled:opacity-50",
  ],
  variants: {
    variant: {
      primary: "bg-primary-normal text-static-white hover:bg-primary-strong",
      outline: "border border-line-normal-normal text-label-normal hover:bg-fill-normal",
      ghost: "text-label-neutral hover:bg-fill-normal",
      danger: "bg-status-negative text-static-white hover:opacity-90",
    },
    size: {
      sm: "h-8 px-3 text-label2-medium",
      md: "h-10 px-4 text-label1-normal-medium",
      lg: "h-12 px-6 text-body1-normal-medium",
    },
  },
  defaultVariants: { variant: "primary", size: "md" },
});

type ButtonProps = React.ComponentPropsWithRef<"button"> &
  VariantProps<typeof buttonVariants> & {
    /**
     * true: 자식 컴포넌트에게 렌더링 위임 (button 태그 사라짐) / false: 일반 button 렌더
     * @default false
     * @example <Button asChild><Link href="/">홈</Link></Button> → <a href="/" class="...">홈</a>
     */
    asChild?: boolean;
  };

/**
 * React 19: ref는 일반 prop — forwardRef/displayName 불필요.
 * ComponentPropsWithRef<"button">에 ref가 포함되어 {...props}로 그대로 전달된다.
 * tv()는 className을 tailwind-merge로 병합하므로 별도 cn() 호출도 불필요.
 */
function Button({ asChild = false, variant, size, className, ...props }: ButtonProps) {
  // asChild가 true이면 Slot으로 렌더 → 자식이 실제 DOM 요소가 됨
  const Comp = asChild ? Slot : "button";

  return <Comp className={buttonVariants({ variant, size, className })} {...props} />;
}

export { Button, buttonVariants };
export type { ButtonProps };
```

> 💡 이 파일에는 훅이 없으므로 `"use client"`가 필요 없습니다 → Server Component에서도 그대로 사용할 수 있습니다. (`onClick`을 넘기는 쪽이 클라이언트 컴포넌트이면 됩니다.)

### asChild 실사용 패턴 모음

```tsx
import Link from "next/link";

// 1. 페이지 이동 — Link에 Button 스타일
//    경로 문자열은 ROUTES 상수(shared/constants/routes.constant.ts) 사용을 권장
<Button asChild>
  <Link href="/dashboard">대시보드</Link>
</Button>

// 2. 외부 링크 — a 태그에 Button 스타일
<Button asChild variant="outline">
  <a href="https://github.com" target="_blank" rel="noopener noreferrer">
    GitHub 바로가기
  </a>
</Button>

// 3. submit 버튼은 asChild 필요 없음
<Button type="submit">제출하기</Button>

// 4. 일반 버튼도 asChild 필요 없음
<Button onClick={handleClick} variant="danger">삭제</Button>
```

---

## 7. Polymorphic Component — 다형성 컴포넌트

### 왜 필요한가?

```tsx
// 디자인 시스템에서 Text 컴포넌트를 다양한 태그로 쓰고 싶음
// h1, h2, h3, p, span, label, legend ... 전부 스타일은 공통

// ❌ 태그마다 컴포넌트 만들면
<Heading1>제목</Heading1>
<Heading2>소제목</Heading2>
<Paragraph>본문</Paragraph>
// 시맨틱 HTML이 필요한데 variant는 동일 → 중복 코드 😩

// ✅ Polymorphic 컴포넌트
<Text as="h1" variant="h1">제목</Text>
<Text as="h2" variant="h2">소제목</Text>
<Text as="p" variant="body">본문</Text>
<Text as={Link} href="/" variant="body">링크</Text>
// as로 태그를 지정하면 그 태그의 HTML 속성도 자동으로 타입 추론! ✅
```

### 구현

```tsx
import { tv, type VariantProps } from "tailwind-variants";

// variant는 DS 타이포그래피 토큰(Pretendard 스케일) 사용. h1에는 DS 브레이크포인트(lg: 1200px) 반응형 내장 예시.
const textVariants = tv({
  variants: {
    variant: {
      h1: "text-heading1-bold lg:text-display2-bold",
      h2: "text-heading2-bold",
      h3: "text-heading3-bold",
      h4: "text-heading4-medium",
      body: "text-body1-normal-regular",
      small: "text-body2-normal-regular",
      caption: "text-caption1-regular",
      label: "text-label1-normal-medium",
    },
    align: {
      left: "text-left",
      center: "text-center",
      right: "text-right",
    },
    color: {
      // 시맨틱 컬러 토큰 — 라이트/다크 자동 전환 (dark: 금지)
      default: "text-label-normal",
      muted: "text-label-alternative",
      primary: "text-primary-normal",
      danger: "text-status-negative",
      success: "text-status-positive",
      inverse: "text-static-white",
    },
  },
  defaultVariants: {
    variant: "body",
    align: "left",
    color: "default",
  },
});

/**
 * Polymorphic 컴포넌트 타입 헬퍼.
 * T extends React.ElementType: HTML 태그 또는 React 컴포넌트.
 * Omit(..., "as" | ...): as가 이미 정의돼 있으므로 중복 방지.
 */
type PolymorphicProps<T extends React.ElementType> = {
  /** 렌더링할 HTML 태그 또는 컴포넌트 */
  as?: T;
  children?: React.ReactNode;
  className?: string;
} & VariantProps<typeof textVariants> &
  Omit<React.ComponentPropsWithoutRef<T>, "as" | "children" | "className">;

/**
 * 다형성 Text 컴포넌트 — as prop으로 렌더링할 태그/컴포넌트를 지정.
 * as에 따라 해당 HTML 속성도 자동으로 타입 추론됨. 훅이 없으므로 Server Component에서도 사용 가능.
 *
 * @example
 * <Text as="h1" variant="h1">메인 타이틀</Text>
 * <Text as={Link} href="/about" variant="small">더 보기</Text>
 * <Text as="label" htmlFor="email" variant="label">이메일</Text>
 */
function Text<T extends React.ElementType = "p">({
  as,
  variant,
  align,
  color,
  children,
  className,
  ...props
}: PolymorphicProps<T>) {
  // as가 없으면 기본값 "p"
  const Component = (as ?? "p") as React.ElementType;

  return (
    <Component className={textVariants({ variant, align, color, className })} {...props}>
      {children}
    </Component>
  );
}

export { Text, textVariants };
```

---

**최종 업데이트**: 2026년 7월 16일
