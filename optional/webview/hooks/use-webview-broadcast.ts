/**
 * 웹뷰 간 브로드캐스트 메시지 수신 훅
 *
 * @description
 * BroadcastChannel 리스너를 React 생명주기에 맞게 설정/정리합니다.
 *
 * @example
 * ```tsx
 * import { useWebViewBroadcast } from "@/shared/hooks/use-webview-broadcast";
 * import { useQueryClient } from "@tanstack/react-query";
 *
 * function MyComponent() {
 *   const queryClient = useQueryClient();
 *
 *   useWebViewBroadcast((message) => {
 *     if (message.type === "post:create") {
 *       queryClient.invalidateQueries({ queryKey: ["posts"] });
 *     }
 *     if (message.type === "logout") {
 *       // 로그아웃 처리
 *     }
 *   });
 *
 *   return <div>...</div>;
 * }
 * ```
 */

"use client";

import { useEffect, useEffectEvent } from "react";

import { type BroadcastMessage, setupBroadcastListener } from "@/shared/utils/webview/webview-broadcast-channel.util";

/**
 * BroadcastChannel 메시지 수신 훅
 *
 * @param callback - 메시지 수신 시 호출될 콜백
 */
export function useWebViewBroadcast(callback: (message: BroadcastMessage) => void): void {
  // callback은 비반응형(Effect Event)으로 취급 — 매 렌더 새 함수가 와도 리스너를 재등록하지 않는다
  const onMessage = useEffectEvent(callback);

  useEffect(() => {
    return setupBroadcastListener((message) => {
      onMessage(message);
    });
  }, []);
}
