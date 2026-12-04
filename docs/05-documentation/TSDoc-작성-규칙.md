# TSDoc 작성 규칙

📍 **위치**: [홈](../00-README.md) > [문서화](../05-documentation/) > TSDoc 작성 규칙

## 📋 목차

- [핵심 원칙](#핵심-원칙)
- [주석 작성 레벨](#주석-작성-레벨)
- [1. 컴포넌트 TSDoc 작성 규칙](#1-컴포넌트-tsdoc-작성-규칙)
- [2. Props 타입 TSDoc 작성 규칙](#2-props-타입-tsdoc-작성-규칙)
- [3. 훅(Hook) TSDoc 작성 규칙](#3-훅hook-tsdoc-작성-규칙)
- [4. API 함수 TSDoc 작성 규칙](#4-api-함수-tsdoc-작성-규칙)
- [5. 유틸리티 함수 TSDoc 작성 규칙](#5-유틸리티-함수-tsdoc-작성-규칙)
- [TSDoc 태그 참조](#tsdoc-태그-참조)

---

## 핵심 원칙

> **모든 export된 요소(컴포넌트, 함수, 훅, 타입)는 반드시 TSDoc 주석을 작성해야 합니다.**
>
> - import 시 호버로 사용법을 즉시 파악할 수 있어야 함
> - 처음 코드를 보는 개발자도 쉽게 이해할 수 있어야 함
> - Props의 의미, 필수/옵션 여부, 기본값이 명확해야 함

---

## 주석 작성 레벨

프로젝트에서는 다음 3가지 레벨의 주석을 사용합니다:

| 레벨                      | 적용 대상       | 포함 내용                    |
| ------------------------- | --------------- | ---------------------------- |
| **Level 1 (필수)**        | 모든 export     | 최소한의 설명                |
| **Level 2 (권장)**        | 대부분의 export | @param, @returns 추가        |
| **Level 3 (복잡한 경우)** | 복잡한 로직     | @example, @throws, @see 추가 |

---

## 1. 컴포넌트 TSDoc 작성 규칙

모든 컴포넌트는 다음 형식의 TSDoc을 작성합니다:

````typescript
/**
 * 컴포넌트의 한 줄 요약 설명
 *
 * 컴포넌트의 상세한 설명. 이 컴포넌트가 하는 일,
 * 어떤 상황에서 사용되는지, 주요 기능은 무엇인지 설명합니다.
 *
 * ## 주요 기능 (선택적)
 * - 기능 1
 * - 기능 2
 *
 * ## 사용 시 주의사항 (필요시)
 * - 주의사항 1
 * - 주의사항 2
 *
 * @param props - 컴포넌트 Props
 *
 * @example
 * ```tsx
 * <ComponentName prop1="value" prop2={true} />
 * ```
 *
 * @see {@link ComponentNameProps} Props 타입 정의
 */
````

> 💡 **React 19 참고**: `ref`는 일반 prop으로 받으므로 `forwardRef`가 필요 없습니다. `ref`를 받는 컴포넌트라면 Props 타입에 `ref` 필드를 선언하고 TSDoc으로 설명하세요.

### 실제 예시

실물 `src/features/auth/LoginForm.tsx`는 props를 받지 않는 컴포넌트라, 파일 헤더 TSDoc이
컴포넌트의 계약(Suspense 필요, DS `negative` 오류 규칙)을 설명합니다.

```typescript
// src/features/auth/LoginForm.tsx (실물 발췌 — 폼 로직·JSX 본문은 실물 파일 참고)
"use client";

/**
 * 로그인 폼 예제 (react-hook-form + zod + 쿠키 기반 인증)
 *
 * useSearchParams를 사용하므로 페이지에서 <Suspense>로 감싸 렌더해야 한다.
 * 프로젝트에 맞게 로그인 방식(소셜/이메일)을 수정하세요.
 *
 * DS 폼 컴포넌트의 인라인 오류는 `negative` prop으로 넘긴다 — 오류 링(ring-status-negative)·
 * 아이콘·aria-invalid·aria-describedby를 DS가 함께 처리한다.
 * FieldErrorText(shared/ui)는 DS 폼 컴포넌트가 아닌 입력에만 쓴다.
 */

import { useRouter, useSearchParams } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import { SolidPrimary, TextField } from "@itandsy/design-system";
import { Controller, useForm } from "react-hook-form";

import { AUTH_COOKIE_KEYS, AUTH_REDIRECT_PARAM } from "@/shared/constants/auth.constant";
import { ROUTES } from "@/shared/constants/routes.constant";
import { type LoginFormValues, loginSchema } from "@/shared/schemas";
import { useAuthStore } from "@/shared/stores/auth.store";
import { setCookie } from "@/shared/utils/cookie.util";

/** 오픈 리다이렉트 방지 — "/"로 시작하는 내부 경로만 허용 ("//"·"/\"는 외부 도메인으로 해석될 수 있음) */
const getSafeRedirect = (value: string | null): string => {
  if (value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")) {
    return value;
  }
  return ROUTES.MAIN.HOME;
};

const LoginForm = () => {
  // ...react-hook-form + zod 폼 로직과 JSX — 실물 파일 참고...
};

export default LoginForm;
```

> 💡 UI 컴포넌트는 [@itandsy/design-system](../09-libraries/optional/itandsy-design-system.md)에서 import합니다. 라이브러리에 이미 있는 컴포넌트는 새로 만들지 마세요. (`disable` prop 이름에 주의 — HTML의 `disabled`가 아닙니다.)

---

## 2. Props 타입 TSDoc 작성 규칙

Props 타입의 각 필드는 다음을 명확히 설명해야 합니다:

- **무엇을 하는가** (용도)
- **필수인가 옵션인가** (`?` 표시)
- **기본값이 있는가** (`@default` 태그)
- **어떻게 사용하는가** (필요시 `@example`)

````typescript
/**
 * ComponentName 컴포넌트의 Props 타입
 */
export type ComponentNameProps = {
  /**
   * Props 필드 설명
   * 추가 설명이 필요한 경우 여러 줄로 작성합니다.
   *
   * @default 기본값 (옵션인 경우)
   *
   * @example
   * ```tsx
   * <Component field="example" />
   * ```
   */
  field: string;

  /**
   * 옵션 필드 설명
   * 옵션 필드는 ? 표시와 함께 기본값을 명시합니다.
   *
   * @default false
   */
  optionalField?: boolean;

  /**
   * 콜백 함수 설명
   * 언제 호출되는지, 무엇을 전달받는지 설명합니다.
   *
   * @param param - 콜백 파라미터 설명
   *
   * @example
   * ```tsx
   * <Component onAction={(data) => console.log(data)} />
   * ```
   */
  onAction?: (param: string) => void;
};
````

### 예시

> 아래는 개념 시연용 가상 예시입니다 — 실물 `src/features/auth/`의 `LoginForm`은 props를 받지
> 않아 Props 타입 파일이 없습니다.

````typescript
// features/example/ExampleForm.type.ts (가상 예시)

/**
 * ExampleForm 컴포넌트의 Props 타입
 */
export type ExampleFormProps = {
  /**
   * 제출 성공 시 호출되는 콜백 함수
   * 서버 반영과 리다이렉트가 완료된 후 호출됩니다.
   *
   * @example
   * ```tsx
   * <ExampleForm onSuccess={() => {
   *   console.log('제출 성공!');
   *   router.push('/dashboard');
   * }} />
   * ```
   */
  onSuccess?: () => void;

  /**
   * 제출 버튼 비활성화 여부
   * true인 경우 폼의 모든 버튼이 비활성화됩니다.
   *
   * @default false
   */
  disabled?: boolean;
};
````

---

## 3. 훅(Hook) TSDoc 작성 규칙

커스텀 훅은 다음을 명확히 설명해야 합니다:

- **용도** (무엇을 하는가)
- **주요 기능** (어떤 기능을 제공하는가)
- **파라미터** (`@param`)
- **반환값** (`@returns` - 각 필드별로)
- **사용 예시** (`@example`)
- **관련 타입** (`@see`)

````typescript
/**
 * 훅의 한 줄 요약
 *
 * 상세한 설명. 이 훅이 무엇을 하는지, 언제 사용하는지,
 * 내부적으로 어떤 로직을 처리하는지 설명합니다.
 *
 * ## 주요 기능
 * - 기능 1
 * - 기능 2
 *
 * @param param1 - 파라미터 설명
 * @param param2 - 파라미터 설명
 *
 * @returns 반환값 설명
 * @returns field1 - 반환값 필드 1 설명
 * @returns field2 - 반환값 필드 2 설명
 *
 * @example
 * ```tsx
 * const { field1, field2 } = useCustomHook(param1, param2);
 * ```
 *
 * @see {@link RelatedType}
 */
````

### 실제 예시

```typescript
// shared/hooks/use-debounce.ts (실물 발췌)
"use client";

import { useEffect, useState } from "react";

/**
 * 디바운스 훅 (Debounce Hook)
 *
 * 값이 변경된 후 지정된 시간이 경과해야 최종 값을 반환합니다.
 * 검색 입력, API 호출 최적화 등에 사용합니다.
 *
 * ## 동작 원리
 * 1. value가 변경될 때마다 타이머 리셋
 * 2. delay(ms) 동안 추가 변경이 없으면 최종 값 반환
 * 3. 컴포넌트 언마운트 시 타이머 자동 정리
 *
 * ## 사용 시나리오
 * - 검색 입력: 타이핑 중에는 API 호출하지 않고, 입력 완료 후 호출
 * - 자동 저장: 입력 완료 후 일정 시간 뒤 저장
 * - 필터링: 필터 값 변경 완료 후 목록 갱신
 *
 * @param value - 디바운스할 값
 * @param delay - 지연 시간 (ms, 기본값: 300)
 * @returns 디바운스된 값
 *
 * @example
 * // 검색 입력 디바운스
 * const [searchTerm, setSearchTerm] = useState("");
 * const debouncedSearchTerm = useDebounce(searchTerm, 500);
 *
 * // debouncedSearchTerm이 변경될 때만 API 호출
 * useEffect(() => {
 *   if (debouncedSearchTerm) {
 *     fetchSearchResults(debouncedSearchTerm);
 *   }
 * }, [debouncedSearchTerm]);
 *
 * return <input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />;
 *
 * @example
 * // TanStack Query와 함께 사용
 * const [keyword, setKeyword] = useState("");
 * const debouncedKeyword = useDebounce(keyword, 300);
 *
 * const { data } = useQuery({
 *   queryKey: ["search", debouncedKeyword],
 *   queryFn: () => searchAPI(debouncedKeyword),
 *   enabled: debouncedKeyword.length > 0,
 * });
 */
export const useDebounce = <T>(value: T, delay = 300): T => {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    // delay 후에 값을 업데이트하는 타이머 설정
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // value 또는 delay가 변경되면 이전 타이머 정리
    // → 마지막 변경 후 delay(ms)가 경과해야 값이 업데이트됨
    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
};
```

> 💡 **메모이제이션 참고**: React Compiler가 켜져 있으므로 훅 반환값을 `useMemo`/`useCallback`으로 감싸지 않습니다. 예외적으로 손으로 감쌌다면 **왜 컴파일러로 부족한지**(외부 라이브러리의 참조 동일성 계약 등)를 TSDoc이나 주석에 남기세요.

---

## 4. API 함수 TSDoc 작성 규칙

이 프로젝트의 API 레이어는 `src/shared/lib/axios.ts`의 **`axiosInstance`(axios)** 기반입니다. 인증 헤더 첨부·401 토큰 갱신은 인터셉터가 처리하므로, TSDoc에는 다음을 명확히 설명해야 합니다:

- **용도** (무엇을 하는가)
- **인증 필요 여부** (인터셉터가 Bearer를 첨부하지만, 비로그인 상태 호출 시 동작)
- **파라미터** (`@param`)
- **반환값** (`@returns`)
- **발생 가능한 에러** (`@throws`)
- **사용 예시** (`@example`)

````typescript
/**
 * API 함수의 한 줄 요약
 *
 * 상세한 설명. 어떤 엔드포인트를 호출하는지,
 * 인증이 필요한지 설명합니다.
 *
 * @param param - 파라미터 설명
 *
 * @returns 반환값 설명
 *
 * @throws {ApiError} 에러 코드 - 에러 설명
 * @throws {ApiError} 에러 코드 - 에러 설명
 *
 * @example
 * ```typescript
 * try {
 *   const result = await apiFunction(param);
 *   console.log(result);
 * } catch (error) {
 *   if (isAxiosError(error) && error.response?.status === 404) {
 *     // 에러 처리 (401 갱신·리다이렉트는 인터셉터가 담당)
 *   }
 * }
 * ```
 *
 * @see {@link RequestType}
 * @see {@link ResponseType}
 */
````

### 예시

> 아래는 작성 형식을 보여주는 가상 예시입니다 — 실물 `entities/user/user.api.ts`의 함수는
> `getMe`·`getUserProfile`이고, `API_ENDPOINTS.USER.TERMS`는 `api.constant.ts`의 확장 예시
> 주석을 해제해야 존재합니다.

````typescript
// entities/user/user.api.ts (가상 예시)
import { isAxiosError } from "axios";

import { API_ENDPOINTS } from "@/shared/constants";
import { axiosInstance } from "@/shared/lib/axios";
import type { ApiResponse } from "@/shared/types/common.type";

import type { UserProfile, SaveTermsAgreementRequest } from "./user.type";

/**
 * 현재 로그인된 사용자의 프로필을 조회합니다
 *
 * 쿠키에 저장된 webAccessToken을 인터셉터가 Authorization 헤더로 첨부하며,
 * 토큰이 만료된 경우 401 → 자동 갱신 후 재시도됩니다 (갱신 실패 시 /login 리다이렉트).
 *
 * @returns 사용자 프로필 정보 (ID, 이름, 이메일, 약관 동의 여부 등)
 *
 * @throws {AxiosError} 401 - 인증 토큰이 없거나 갱신 실패
 * @throws {AxiosError} 500 - 서버 내부 에러
 *
 * @example
 * ```typescript
 * const profile = await getCurrentUserProfile();
 * console.log(profile.name);
 *
 * if (!profile.isTermsAgreed) {
 *   // 약관 동의 페이지로 이동
 *   router.push('/terms');
 * }
 * ```
 *
 * @see {@link UserProfile}
 */
export const getCurrentUserProfile = async (): Promise<UserProfile> => {
  const { data } = await axiosInstance.get<ApiResponse<UserProfile>>(API_ENDPOINTS.AUTH.ME);
  return data.data;
};

/**
 * 사용자의 약관 동의를 저장합니다
 *
 * 회원가입 또는 약관 업데이트 시 사용자의 동의 여부를 서버에 저장합니다.
 * 필수 약관에 동의하지 않으면 400 에러가 발생합니다.
 *
 * @param data - 약관 동의 정보
 * @param data.termsAgreed - 이용약관 동의 여부 (필수)
 * @param data.privacyAgreed - 개인정보 처리방침 동의 여부 (필수)
 * @param data.marketingAgreed - 마케팅 정보 수신 동의 여부 (선택)
 *
 * @returns 저장 성공 여부 (void)
 *
 * @throws {AxiosError} 400 - 필수 약관에 동의하지 않음
 * @throws {AxiosError} 500 - 서버 내부 에러
 *
 * @example
 * ```typescript
 * try {
 *   await saveTermsAgreement({
 *     termsAgreed: true,
 *     privacyAgreed: true,
 *     marketingAgreed: false
 *   });
 *
 *   console.log('약관 동의 저장 완료');
 *   router.push('/dashboard');
 * } catch (error) {
 *   if (isAxiosError(error) && error.response?.status === 400) {
 *     alert('필수 약관에 동의해주세요');
 *   }
 * }
 * ```
 *
 * @see {@link SaveTermsAgreementRequest}
 */
export const saveTermsAgreement = async (data: SaveTermsAgreementRequest): Promise<void> => {
  await axiosInstance.post(API_ENDPOINTS.USER.TERMS, data);
};
````

---

## 5. 유틸리티 함수 TSDoc 작성 규칙

유틸리티 함수는 간결하되 명확한 설명이 필요합니다:

````typescript
/**
 * 함수의 한 줄 요약
 *
 * 상세한 설명 (필요시)
 *
 * @param param - 파라미터 설명
 *
 * @returns 반환값 설명
 *
 * @example
 * ```typescript
 * const result = utilFunction(param);
 * ```
 */
````

> 💡 **`cn`은 직접 만들지 마세요.** 클래스 병합 유틸리티 `cn`은 `@itandsy/design-system`이 export합니다 (`import { cn } from "@itandsy/design-system"`). 라이브러리의 tailwind-variants(tv)와 동일한 병합 규칙을 공유하므로, `shared/utils`에 clsx + tailwind-merge 조합을 다시 구현하면 안 됩니다.

### 실제 예시

```typescript
// shared/utils/format.util.ts (실물 발췌 — 본문은 실물 파일 참고)

type DateFormat = "YYYY.MM.DD" | "YYYY-MM-DD" | "YYYY년 MM월 DD일" | "MM.DD" | "YYYY.MM.DD HH:mm" | "relative";

/**
 * 날짜를 지정된 형식의 문자열로 변환합니다.
 *
 * 서비스 기준 타임존(Asia/Seoul)으로 변환하므로 서버·클라이언트 결과가 항상 같습니다.
 * "relative" 포맷은 실행 시각 기준이므로 클라이언트 전용입니다.
 *
 * @param date - 변환할 날짜 (Date 객체, ISO 문자열, 타임스탬프)
 * @param format - 출력 형식 (기본값: "YYYY.MM.DD")
 * @returns 포맷팅된 날짜 문자열. 유효하지 않은 날짜는 빈 문자열 반환
 *
 * @example
 * formatDate("2025-01-15") // "2025.01.15"
 * formatDate("2025-01-15T14:30:00Z", "YYYY년 MM월 DD일") // "2025년 01월 15일" (UTC 14:30 = KST 23:30, 같은 날)
 * formatDate(new Date(), "relative") // "방금 전"
 * formatDate(1705276800000, "YYYY-MM-DD") // "2024-01-15" (2024-01-15T00:00:00Z = KST 09:00)
 */
export const formatDate = (date: Date | string | number, format: DateFormat = "YYYY.MM.DD"): string => { ... };
```

```typescript
// shared/utils/format.util.ts (실물 발췌)

/**
 * 문자열을 지정된 길이로 자르고 말줄임표(...)를 추가합니다.
 *
 * 길이는 UTF-16 코드유닛이 아니라 코드포인트 기준으로 셉니다. (이모지가 반토막 나지 않음)
 *
 * @param text - 원본 문자열
 * @param maxLength - 최대 길이 (기본값: 20)
 * @param suffix - 말줄임 문자 (기본값: "...")
 * @returns 잘린 문자열. 원본이 maxLength 이하이면 그대로 반환
 *
 * @example
 * truncateText("이것은 매우 긴 텍스트입니다", 10) // "이것은 매우 긴 텍..."
 * truncateText("짧은 텍스트", 20) // "짧은 텍스트"
 * truncateText("Custom suffix", 10, "…") // "Custom suf…"
 * truncateText("가나다라마🎉바사", 6) // "가나다라마🎉..."
 */
export const truncateText = (text: string, maxLength = 20, suffix = "..."): string => {
  const characters = Array.from(text);
  if (characters.length <= maxLength) return text;
  return characters.slice(0, maxLength).join("") + suffix;
};
```

---

## TSDoc 태그 참조

| 태그         | 용도             | 예시                                 |
| ------------ | ---------------- | ------------------------------------ |
| `@param`     | 파라미터 설명    | `@param value - 입력값`              |
| `@returns`   | 반환값 설명      | `@returns 변환된 문자열`             |
| `@throws`    | 발생 가능한 에러 | `@throws {ApiError} 401 - 인증 실패` |
| `@example`   | 사용 예시        | 코드 블록으로 예시 제공              |
| `@see`       | 관련 참조        | `@see {@link UserProfile}`           |
| `@default`   | 기본값           | `@default false`                     |
| `@typeParam` | 제네릭 타입 설명 | `@typeParam T - 데이터 타입`         |

---

**관련 문서**:

- [주석 작성 원칙](./주석-작성-원칙.md)
- [컴포넌트 구조](../06-code-style/컴포넌트-구조.md)
- [타입 작성 규칙](../04-type-system/타입-작성-규칙.md)

**최종 업데이트**: 2026년 7월 16일
