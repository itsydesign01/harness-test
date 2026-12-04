/**
 * UI 상태 관리 스토어 (UI Store)
 *
 * 사이드바, 글로벌 로딩 등 전역 UI 상태를 관리합니다.
 *
 * ## 설계 원칙
 * - persist 미사용: UI 상태는 새로고침 시 초기화되는 것이 자연스럽습니다.
 * - devtools 사용: Redux DevTools에서 UI 상태 변경을 추적할 수 있습니다.
 *
 * ## 사용 예시
 * Zustand v5는 셀렉터를 생략하면 상태 객체 전체를 구독합니다(자동 shallow 비교 없음).
 * `useUiStore()`로 통째로 꺼내면 무관한 필드(isGlobalLoading 등)가 바뀔 때도 리렌더되므로
 * 필요한 값만 셀렉터로 꺼내고, 여러 값이 필요하면 `useShallow`를 씁니다.
 *
 * ```tsx
 * // 사이드바 제어
 * const isSidebarOpen = useUiStore((state) => state.isSidebarOpen);
 * const toggleSidebar = useUiStore((state) => state.toggleSidebar);
 *
 * // 여러 값을 한 번에
 * import { useShallow } from "zustand/react/shallow";
 * const { isSidebarOpen, toggleSidebar } = useUiStore(
 *   useShallow((state) => ({ isSidebarOpen: state.isSidebarOpen, toggleSidebar: state.toggleSidebar }))
 * );
 *
 * // 글로벌 로딩
 * const setGlobalLoading = useUiStore((state) => state.setGlobalLoading);
 * setGlobalLoading(true);
 * await heavyOperation();
 * setGlobalLoading(false);
 * ```
 */

import { create } from "zustand";
import { devtools } from "zustand/middleware";

// ─── 타입 정의 ───

/** UI 스토어 상태 타입 */
interface UiState {
  /** 사이드바 열림 여부 */
  isSidebarOpen: boolean;
  /** 글로벌 로딩 표시 여부 */
  isGlobalLoading: boolean;
}

/** UI 스토어 액션 타입 */
interface UiActions {
  /** 사이드바 열기 */
  openSidebar: () => void;
  /** 사이드바 닫기 */
  closeSidebar: () => void;
  /** 사이드바 토글 */
  toggleSidebar: () => void;
  /** 글로벌 로딩 설정 */
  setGlobalLoading: (isLoading: boolean) => void;
  /** 상태 초기화 */
  reset: () => void;
}

// ─── 초기 상태 ───

const initialState: UiState = {
  isSidebarOpen: false,
  isGlobalLoading: false,
};

// ─── 스토어 생성 ───

export const useUiStore = create<UiState & UiActions>()(
  devtools(
    (set) => ({
      ...initialState,

      openSidebar: () => set({ isSidebarOpen: true }, false, "ui/openSidebar"),

      closeSidebar: () => set({ isSidebarOpen: false }, false, "ui/closeSidebar"),

      toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen }), false, "ui/toggleSidebar"),

      setGlobalLoading: (isLoading) => set({ isGlobalLoading: isLoading }, false, "ui/setGlobalLoading"),

      reset: () => set(initialState, false, "ui/reset"),
    }),
    { name: "UiStore" }
  )
);
