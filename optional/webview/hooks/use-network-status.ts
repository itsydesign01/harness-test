/**
 * 네트워크 상태 감지 훅
 *
 * @description
 * 온라인/오프라인 상태를 감지하여 UI에 반영할 수 있습니다.
 * 모바일 웹뷰 환경에서 네트워크 불안정 시 사용자에게 알림을 제공할 수 있습니다.
 *
 * @example
 * ```tsx
 * import { useNetworkStatus } from "@/shared/hooks/use-network-status";
 *
 * function App() {
 *   const { isOnline } = useNetworkStatus();
 *
 *   return (
 *     <div>
 *       {!isOnline && (
 *         <div className="offline-banner">
 *           네트워크 연결이 끊어졌습니다.
 *         </div>
 *       )}
 *       <MainContent />
 *     </div>
 *   );
 * }
 * ```
 */

"use client";

import { useSyncExternalStore } from "react";

const subscribe = (onStoreChange: () => void): (() => void) => {
  window.addEventListener("online", onStoreChange);
  window.addEventListener("offline", onStoreChange);

  return () => {
    window.removeEventListener("online", onStoreChange);
    window.removeEventListener("offline", onStoreChange);
  };
};

// onLine을 노출하지 않는 런타임(일부 구형 웹뷰)에서는 판단 근거가 없으므로 온라인으로 간주한다
const getSnapshot = (): boolean => (typeof navigator.onLine === "boolean" ? navigator.onLine : true);

// 서버에는 네트워크 상태가 없다. 서버 렌더와 hydration 첫 렌더가 이 값을 공유해야 mismatch가 없다
// (Node 21+ 전역 navigator에는 onLine이 없어 getSnapshot을 서버에서 쓸 수도 없다)
const getServerSnapshot = (): boolean => true;

/**
 * 네트워크 상태 훅
 *
 * 실제 상태는 hydration 직후 재렌더에서 반영되므로, 첫 렌더는 항상 온라인입니다.
 *
 * @returns `{ isOnline }` - 현재 온라인 상태
 */
export function useNetworkStatus(): { isOnline: boolean } {
  const isOnline = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return { isOnline };
}
