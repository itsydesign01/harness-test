/**
 * 웹뷰 뒤로가기 핸들러 훅
 *
 * @description
 * Android 하드웨어 백버튼 또는 스와이프 백 제스처를 가로채서
 * 모달 닫기, 단계 뒤로가기 등 커스텀 동작을 수행합니다.
 *
 * 웹뷰에서 기본 `history.back()`이 호출되면 웹뷰가 닫힐 수 있어
 * 모달이나 멀티스텝 플로우에서 원치 않는 동작을 방지합니다.
 *
 * @example
 * ```tsx
 * import { useWebViewBackHandler } from "@/shared/hooks/use-webview-back-handler";
 *
 * function ModalComponent({ isOpen, onClose }: Props) {
 *   // 모달이 열려있을 때 백버튼으로 모달 닫기
 *   useWebViewBackHandler(() => {
 *     if (isOpen) {
 *       onClose();
 *       return true; // 백버튼 이벤트 소비됨
 *     }
 *     return false; // 기본 동작 수행
 *   });
 *
 *   return isOpen ? <div>Modal Content</div> : null;
 * }
 * ```
 */

"use client";

import { useEffect, useEffectEvent } from "react";

import { isWebView } from "@/shared/utils/webview/is-web-view.util";

/** 이 훅이 push한 더미 history 항목을 식별하는 마커 (언마운트 시 회수 판단에 사용) */
const BACK_HANDLER_STATE = { __webviewBackHandler: true } as const;

const hasBackHandlerState = (): boolean => window.history.state?.__webviewBackHandler === true;

/**
 * 뒤로가기 핸들러 훅
 *
 * @param handler - 뒤로가기 이벤트 핸들러. true 반환 시 이벤트를 소비하고, false 반환 시 기본 동작 수행
 */
export function useWebViewBackHandler(handler: () => boolean): void {
  // handler는 비반응형(Effect Event)으로 취급 — 매 렌더 새 함수가 와도 리스너를 재등록하지 않는다
  const onBack = useEffectEvent(handler);

  useEffect(() => {
    if (!isWebView()) return;

    const onPopState = () => {
      if (onBack()) {
        // 이벤트가 소비되었으므로 더미 state를 다시 push하여 뒤로가기 대기 상태 유지
        window.history.pushState(BACK_HANDLER_STATE, "", window.location.href);
      }
    };

    // 더미 history state를 push하여 popstate 이벤트를 받을 수 있게 함
    window.history.pushState(BACK_HANDLER_STATE, "", window.location.href);
    window.addEventListener("popstate", onPopState);

    return () => {
      window.removeEventListener("popstate", onPopState);

      // 더미 항목이 아직 소비되지 않았다면 회수한다 (반복 마운트 시 히스토리 누적 방지)
      if (hasBackHandlerState()) {
        window.history.back();
      }
    };
  }, []);
}
