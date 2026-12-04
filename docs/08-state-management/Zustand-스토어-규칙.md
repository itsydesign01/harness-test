# Zustand 스토어 작성 규칙

📍 **위치**: [홈](../00-README.md) > [상태 관리](../08-state-management/) > Zustand 스토어 규칙

---

## 📋 목차

1. [🎯 기본 구조](#-기본-구조)
2. [📚 네이밍 규칙](#-네이밍-규칙)
3. [🔍 Store vs TanStack Query 사용 기준](#-store-vs-tanstack-query-사용-기준)
4. [🔍 Next.js(App Router)에서의 규칙](#-nextjsapp-router에서의-규칙)
5. [📚 미들웨어 사용 가이드](#-미들웨어-사용-가이드)
6. [💡 선택적 구독 (성능 최적화)](#-선택적-구독-성능-최적화)
7. [💡 비동기 액션](#-비동기-액션)

---

## 🎯 기본 구조

zustand `^5` 기준입니다. 스토어 파일 자체에는 `"use client"`가 필요 없지만, **스토어 훅을 호출하는 컴포넌트는 반드시 클라이언트 컴포넌트**(`"use client"`)여야 합니다.

스토어에는 **UI 파생 상태·플래그만** 둡니다. 서버에서 온 데이터(유저 프로필 등)는 TanStack Query 캐시가 원본이고, 토큰은 쿠키에만 저장합니다 — 아래 예시가 `user` 객체가 아니라 `isAuthenticated` 플래그만 들고 있는 이유입니다 (실물: `src/shared/stores/auth.store.ts`).

```typescript
// shared/stores/auth.store.ts (실물 축약)
import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";

interface AuthState {
  // 상태 — 서버 데이터(유저 프로필)·토큰은 저장하지 않는다. UI 렌더링용 플래그만.
  isAuthenticated: boolean;

  // 액션
  login: () => void; // 쿠키에 토큰 저장 후 호출
  logout: () => void; // 쿠키 삭제 + 상태 초기화
  reset: () => void;
}

const initialState = {
  isAuthenticated: false,
};

export const useAuthStore = create<AuthState>()(
  devtools(
    persist(
      (set) => ({
        ...initialState,

        login: () => set({ isAuthenticated: true }),
        logout: () => set({ isAuthenticated: false }),
        reset: () => set(initialState),
      }),
      { name: "auth-storage" } // localStorage 키
    ),
    { name: "AuthStore" } // Redux DevTools 표시명
  )
);
```

> 실물에는 여기에 persist 복원 제어(`skipHydration` + `hasHydrated` 플래그)가 더 있습니다 —
> [Next.js(App Router)에서의 규칙](#-nextjsapp-router에서의-규칙)의 정본 패턴 참고.

---

## 📚 네이밍 규칙

| 항목    | 규칙                                                        | 예시                              |
| ------- | ----------------------------------------------------------- | --------------------------------- |
| 파일명  | `[도메인].store.ts`                                         | `user.store.ts`, `cart.store.ts`  |
| 훅 이름 | `use[Domain]Store`                                          | `useUserStore`, `useCartStore`    |
| 액션    | `동사 + 명사`                                               | `setUser`, `addItem`, `clearCart` |
| 위치    | 기본 → `shared/stores/`, 특정 슬라이스 전용 → 슬라이스 루트 | `shared/stores/auth.store.ts`     |

---

## 🔍 Store vs TanStack Query 사용 기준

| 상황                     | 권장 도구         | 이유                                                                        |
| ------------------------ | ----------------- | --------------------------------------------------------------------------- |
| 서버에서 가져온 데이터   | TanStack Query    | 캐싱, 동기화, 백그라운드 업데이트                                           |
| UI 상태 (모달, 사이드바) | Zustand           | 서버 동기화 불필요                                                          |
| 인증 상태 플래그         | Zustand + persist | 로컬 지속성 필요 — 단, 토큰·유저 프로필이 아니라 `isAuthenticated` 플래그만 |
| 폼 입력 상태             | React useState    | 컴포넌트 로컬 상태                                                          |
| 전역 설정 (언어 등)      | Zustand + persist | 전역 공유 + 지속성                                                          |

> 테마(라이트/다크)는 Zustand로 관리하지 않습니다. `@itandsy/design-system`의 `ThemeProvider` + `ThemeScript`가 `:root[data-theme]` 캐스케이드로 처리합니다 (실물: `src/app/layout.tsx`, `src/app/providers/Providers.tsx`).

---

## 🔍 Next.js(App Router)에서의 규칙

```typescript
// ❌ 서버 코드에서 스토어 접근 - 스토어는 모듈 스코프 싱글턴이라 요청 간에 상태가 공유됨
// RSC, 서버 액션, src/proxy.ts에서 useAuthStore.getState() / setState() 호출 금지

// ❌ persist 복원 전 값으로 첫 렌더를 분기 - 서버 HTML과 달라져 hydration 에러 발생
const count = useCartStore((state) => state.items.length);
return <Badge>{count}</Badge>;
```

### 정본 패턴 — `skipHydration` + 수동 `rehydrate()` + `hasHydrated`

persist 스토어의 hydration 제어는 아래 3단 배선이 정본입니다 (실물: `src/shared/stores/auth.store.ts` + `src/app/providers/Providers.tsx`).

```typescript
// 1) 스토어 — skipHydration으로 자동 복원을 끄고, 복원 완료 플래그를 둔다
persist(
  (set) => ({
    ...initialState, // hasHydrated: false 포함
    setHasHydrated: (hasHydrated) => set({ hasHydrated }),
    // ...액션
  }),
  {
    name: "auth-storage",
    partialize: (state) => ({ isAuthenticated: state.isAuthenticated }),
    // SSR mismatch 방지 — 서버 HTML(false)과 첫 클라이언트 렌더를 일치시킨다
    skipHydration: true,
    // 복원 실패여도 "복원 시도 완료"로 표시해 소비자가 무한 대기하지 않게 한다
    onRehydrateStorage: () => () => {
      useAuthStore.getState().setHasHydrated(true);
    },
  }
);
```

```tsx
// 2) Providers.tsx — 마운트 후 수동 복원 (실물: src/app/providers/Providers.tsx)
useEffect(() => {
  useAuthStore.persist.rehydrate();
}, []);
```

```tsx
// 3) 소비처 — hasHydrated가 false인 동안은 "미인증"이 아니라 "복원 전"으로 다룬다
const hasHydrated = useAuthStore((state) => state.hasHydrated);
const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
if (!hasHydrated) return <Skeleton />; // 가드·분기 렌더 보류
return isAuthenticated ? <Dashboard /> : <LoginPrompt />;
```

**대안** — 스토어에 hydration 배선을 추가하기 애매한 소규모 소비처는 컴포넌트 로컬 마운트 플래그로도 막을 수 있습니다. 단, 소비처마다 반복되고 "복원 전"과 "마운트 전"을 구분하지 못하므로 persist 스토어를 새로 만들 때는 위 정본 패턴을 쓰세요.

```tsx
// 마운트 완료 후에만 persist 값을 표시 (대안)
const [hydrated, setHydrated] = useState(false);
useEffect(() => setHydrated(true), []);
if (!hydrated) return <Skeleton />;
return <Badge>{count}</Badge>;
```

| 규칙                                  | 이유                                             |
| ------------------------------------- | ------------------------------------------------ |
| 스토어 훅은 클라이언트 컴포넌트에서만 | RSC에는 상태/이벤트가 없음 (빌드 에러)           |
| 서버 코드에서 `getState()` 금지       | 모듈 싱글턴이라 사용자 간 상태 누수 위험         |
| persist 값은 hydration 이후 사용      | 서버 렌더 시점에는 localStorage가 없음           |
| 서버 데이터를 스토어에 복사 금지      | 원본은 TanStack Query 캐시 — 이중 관리 시 불일치 |

---

## 📚 미들웨어 사용 가이드

```typescript
// 1. devtools - 개발 시 Redux DevTools로 상태 디버깅
devtools(store, { name: "StoreName" })

// 2. persist - localStorage/sessionStorage 지속성
persist(store, {
  name: "storage-key",
  partialize: (state) => ({ isAuthenticated: state.isAuthenticated }), // 일부만 저장
})

// 3. immer - 불변성 관리 (복잡한 중첩 객체, 별도 설치: pnpm add immer)
immer(store)

// 조합 예시 (바깥에서 안쪽으로 적용)
create<State>()(
  devtools(
    persist(
      immer((set) => ({ ... })),
      { name: "key" },
    ),
    { name: "StoreName" },
  ),
)
```

---

## 💡 선택적 구독 (성능 최적화)

**어떤 상태 변경이 리렌더를 일으키는지는 selector가 결정**합니다. 선택 구독 규칙은 메모이제이션 여부와 무관하게 항상 필요합니다.

```typescript
// ❌ 전체 스토어 구독 - 모든 상태 변경에 리렌더링
const { isAuthenticated } = useAuthStore();

// ✅ 필요한 상태만 선택 구독
const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
const addItem = useCartStore((state) => state.addItem);

// ✅ 여러 값을 shallow로 구독
import { useShallow } from "zustand/react/shallow";

const { isAuthenticated, hasHydrated } = useAuthStore(
  useShallow((state) => ({
    isAuthenticated: state.isAuthenticated,
    hasHydrated: state.hasHydrated,
  }))
);
```

---

## 💡 비동기 액션

서버 데이터 페칭은 TanStack Query가 기본입니다. 인증처럼 비동기 결과의 **파생 플래그를 전역으로 들고 있어야 하는 경우**에도, 이 프로젝트는 **스토어 액션 안에서 API를 직접 `await`하지 않습니다** — API 호출과 로딩·에러 상태는 TanStack Query mutation이 갖고, 스토어 액션은 그 결과를 반영하는 **동기 플래그 전환만** 합니다 (실물: `src/shared/stores/auth.store.ts` + `src/features/auth/auth.mutation.ts`).

이때도 [서버 데이터를 스토어에 복사 금지](#-nextjsapp-router에서의-규칙) 규칙은 그대로 적용됩니다 — 응답 본문(유저 프로필 등)은 스토어에 담지 않고, 토큰은 쿠키에, 스토어에는 **파생 플래그만** 남깁니다.

```typescript
// 1) 스토어 — 액션은 동기 플래그 전환만 한다 (실물: src/shared/stores/auth.store.ts 축약)
login: () => set({ isAuthenticated: true }), // 쿠키에 토큰 저장 후 호출
```

```typescript
// 2) 로그인 흐름 — API 호출·로딩·에러 상태는 TanStack Query mutation이 담당
//    (실물: src/features/auth/auth.mutation.ts 축약)
"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { AUTH_COOKIE_KEYS } from "@/shared/constants/auth.constant";
import { QUERY_KEYS } from "@/shared/constants/query-keys.constant";
import { useAuthStore } from "@/shared/stores/auth.store";
import { setCookie } from "@/shared/utils/cookie.util";

import { login } from "./auth.api"; // (request: LoginRequest) => Promise<LoginResponse>

export const useLoginMutation = () => {
  const queryClient = useQueryClient();
  const setLoggedIn = useAuthStore((state) => state.login);

  return useMutation({
    mutationFn: login,
    onSuccess: (data) => {
      // 토큰은 쿠키에만 — 만료일은 서버 토큰 수명에 맞춰 조정한다
      setCookie(AUTH_COOKIE_KEYS.ACCESS_TOKEN, data.accessToken, 1);
      setCookie(AUTH_COOKIE_KEYS.REFRESH_TOKEN, data.refreshToken, 30);

      // 응답의 유저 정보는 저장하지 않는다 — 원본은 TanStack Query 캐시(useMeQuery)
      setLoggedIn(); // 스토어에는 파생 플래그만 반영
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUTH.all });
    },
  });
};
```

로딩·에러 상태도 mutation이 이미 제공하므로(`isPending`·`error`) 스토어에 `isSubmitting` 같은 상태를 중복으로 두지 않습니다.

```typescript
// ❌ 스토어 액션 안에서 API를 직접 await — 로그인 경로가 useLoginMutation과 이중화되고,
//    로딩·에러 상태가 TanStack Query와 어긋난다
login: async (credentials) => {
  set({ isSubmitting: true });
  const { accessToken } = await loginApi(credentials);
  // ...
},
```

---

**관련 문서**:

- [TanStack Query 사용법](./TanStack-Query-사용법.md)
- [폴더 구조](../02-architecture/폴더-구조.md)

**최종 업데이트**: 2026년 8월 25일
