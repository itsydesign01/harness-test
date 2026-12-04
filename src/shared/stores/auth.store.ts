/**
 * 인증 상태 관리 스토어 (Auth Store)
 *
 * 쿠키 기반 인증 아키텍처에서 클라이언트 측 인증 상태를 관리합니다.
 *
 * ## 설계 원칙
 * - **토큰은 쿠키에만 저장**합니다 (Zustand에 토큰을 저장하지 않음).
 * - 이 스토어는 `isAuthenticated` 플래그만 관리하여 UI 렌더링에 사용합니다.
 * - 서버에서는 proxy(Next 16의 구 middleware)가 쿠키를 직접 확인하여 인증을 처리합니다.
 * - 서버 데이터(유저 프로필, 설정 등)는 TanStack Query로 관리합니다.
 * - persist 미들웨어로 새로고침 시에도 인증 상태를 유지합니다.
 *
 * ## 인증 흐름
 * ```
 * 로그인 → API 응답 → 쿠키에 토큰 저장 → store.login()
 * 요청 → Axios가 쿠키에서 토큰 읽기 → Authorization 헤더 첨부
 * SSR → proxy가 쿠키 확인 → 리다이렉트 처리
 * 로그아웃 → store.logout() → 쿠키 삭제 + 상태 초기화
 * ```
 *
 * ## 사용 예시
 * Zustand v5는 셀렉터를 생략하면 상태 객체 전체를 구독하므로(자동 shallow 비교 없음)
 * 항상 필요한 값만 셀렉터로 꺼냅니다. 여러 값이 필요하면 `useShallow`를 씁니다.
 *
 * ```tsx
 * // 로그인 처리 (API 호출 후)
 * const login = useAuthStore((state) => state.login);
 * setCookie(AUTH_COOKIE_KEYS.ACCESS_TOKEN, response.accessToken);
 * login();
 *
 * // 인증 상태 확인 — hasHydrated가 false인 동안은 "미로그인"이 아니라 "복원 전"이다.
 * const hasHydrated = useAuthStore((state) => state.hasHydrated);
 * const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
 * if (!hasHydrated) return null; // 가드·분기 렌더 보류
 *
 * // 로그아웃
 * const logout = useAuthStore((state) => state.logout);
 * logout(); // 쿠키 삭제 + 상태 초기화
 * ```
 */

import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";

import { deleteAllAuthCookies } from "@/shared/utils/cookie.util";

// ─── 타입 정의 ───

/** 인증 스토어 상태 타입 */
interface AuthState {
  /** 인증 여부 (UI 렌더링용) */
  isAuthenticated: boolean;
  /**
   * persist 복원 완료 여부
   * skipHydration 때문에 첫 렌더의 isAuthenticated는 항상 false다.
   * 이 값이 false인 동안은 "미인증"이 아니라 "아직 모름"으로 다뤄야 한다.
   */
  hasHydrated: boolean;
}

/** 인증 스토어 액션 타입 */
interface AuthActions {
  /**
   * 로그인 처리
   * 쿠키에 토큰을 저장한 후 호출합니다.
   * isAuthenticated를 true로 변경하여 UI를 업데이트합니다.
   */
  login: () => void;

  /**
   * 로그아웃 처리
   * 인증 쿠키를 삭제하고 상태를 초기화합니다.
   */
  logout: () => void;

  /**
   * 상태 초기화
   * 앱 초기화 시 사용합니다.
   */
  reset: () => void;

  /**
   * persist 복원 완료 표시
   * persist의 onRehydrateStorage에서 호출합니다.
   */
  setHasHydrated: (hasHydrated: boolean) => void;
}

// ─── 초기 상태 ───

const initialState: AuthState = {
  isAuthenticated: false,
  hasHydrated: false,
};

// ─── 스토어 생성 ───

export const useAuthStore = create<AuthState & AuthActions>()(
  devtools(
    persist(
      (set) => ({
        ...initialState,

        login: () => set({ isAuthenticated: true }, false, "auth/login"),

        logout: () => {
          // 인증 관련 쿠키 삭제
          if (typeof window !== "undefined") {
            deleteAllAuthCookies();
          }
          // hasHydrated는 복원 진행 상태이므로 로그아웃/초기화로 되돌리지 않는다
          set({ isAuthenticated: false }, false, "auth/logout");
        },

        reset: () => set({ isAuthenticated: false }, false, "auth/reset"),

        setHasHydrated: (hasHydrated) => set({ hasHydrated }, false, "auth/setHasHydrated"),
      }),
      {
        name: "auth-storage",
        partialize: (state) => ({
          isAuthenticated: state.isAuthenticated,
        }),
        // SSR mismatch 방지 — 서버 HTML(false)과 첫 클라이언트 렌더를 일치시키고,
        // Providers 마운트 후 useAuthStore.persist.rehydrate()로 복원한다.
        skipHydration: true,
        // 복원 실패(state === undefined)여도 "복원 시도 완료"로 표시해 소비자가 무한 대기하지 않게 한다
        onRehydrateStorage: () => () => {
          useAuthStore.getState().setHasHydrated(true);
        },
      }
    ),
    { name: "AuthStore" }
  )
);
