/**
 * 웹뷰 간 데이터 동기화를 위한 BroadcastChannel 유틸리티
 *
 * @description
 * 여러 웹뷰가 열려있을 때, 하나의 웹뷰에서 작업을 수행하면
 * 다른 웹뷰들이 최신 데이터를 가져올 수 있도록 메시지를 브로드캐스트합니다.
 *
 * @example
 * ```ts
 * // 메시지 타입 정의 (프로젝트별 커스터마이징)
 * export type BroadcastMessageType =
 *   | "post:create"
 *   | "post:update"
 *   | "post:delete"
 *   | "logout";
 *
 * export type BroadcastMessage = {
 *   type: BroadcastMessageType;
 *   timestamp: number;
 *   postId?: number;
 * };
 *
 * // 메시지 전송
 * broadcastToOtherWebViews({
 *   type: "post:create",
 *   timestamp: Date.now(),
 *   postId: 123,
 * });
 *
 * // 메시지 수신
 * const cleanup = setupBroadcastListener((message) => {
 *   if (message.type === "post:create") {
 *     // React Query 캐시 무효화 등
 *   }
 * });
 * ```
 */

/**
 * 브로드캐스트 메시지 기본 타입
 *
 * @description
 * 프로젝트에서 discriminated union으로 확장하여 타입 안전하게 사용하세요.
 *
 * @example
 * ```ts
 * // src/types/webview-broadcast.ts
 * type AppBroadcastMessage =
 *   | { type: "post:create"; timestamp: number; postId: number }
 *   | { type: "post:update"; timestamp: number; postId: number }
 *   | { type: "logout"; timestamp: number };
 *
 * // 타입 안전한 broadcast/listener 생성
 * const broadcast = (msg: AppBroadcastMessage) =>
 *   broadcastToOtherWebViews(msg);
 * const listen = (cb: (msg: AppBroadcastMessage) => void) =>
 *   setupBroadcastListener(cb as (msg: BroadcastMessage) => void);
 * ```
 */
export interface BroadcastMessage {
  type: string;
  timestamp: number;
  [key: string]: unknown;
}

/**
 * BroadcastChannel 인스턴스 (싱글톤)
 */
let broadcastChannel: BroadcastChannel | null = null;

import { WEBVIEW_CONFIG } from "./webview-config.util";

/**
 * BroadcastChannel 인스턴스를 가져옵니다.
 * 웹뷰 환경이 아니거나 지원하지 않으면 null을 반환합니다.
 *
 * @returns BroadcastChannel 인스턴스 또는 null
 */
const getBroadcastChannel = (): BroadcastChannel | null => {
  // SSR 환경에서는 BroadcastChannel을 사용할 수 없음
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return null;
  }

  // 싱글톤 패턴: 이미 생성된 인스턴스가 있으면 재사용
  if (!broadcastChannel) {
    try {
      broadcastChannel = new BroadcastChannel(WEBVIEW_CONFIG.BROADCAST_CHANNEL_NAME);
    } catch (error) {
      console.error("[BroadcastChannel] 생성 실패:", error);
      return null;
    }
  }

  return broadcastChannel;
};

/**
 * 다른 웹뷰들에게 메시지를 브로드캐스트합니다.
 *
 * @param message - 브로드캐스트할 메시지
 * @returns 메시지 전송 성공 여부
 *
 * @example
 * ```ts
 * broadcastToOtherWebViews({
 *   type: "post:create",
 *   timestamp: Date.now(),
 *   postId: 123,
 * });
 * ```
 */
export const broadcastToOtherWebViews = (message: BroadcastMessage): boolean => {
  const channel = getBroadcastChannel();
  if (!channel) {
    if (process.env.NODE_ENV === "development") {
      console.warn("[BroadcastChannel] 채널을 사용할 수 없습니다.");
    }
    return false;
  }

  try {
    channel.postMessage(message);
    if (process.env.NODE_ENV === "development") {
      console.info("[BroadcastChannel] 메시지 브로드캐스트:", message);
    }
    return true;
  } catch (error) {
    console.error("[BroadcastChannel] 메시지 전송 실패:", error);
    return false;
  }
};

/**
 * 브로드캐스트 메시지 리스너를 설정합니다.
 *
 * @param callback - 메시지를 받을 때 호출될 콜백 함수
 * @returns 리스너 제거 함수 (cleanup)
 *
 * @example
 * ```ts
 * // React 컴포넌트에서 사용
 * useEffect(() => {
 *   const cleanup = setupBroadcastListener((message) => {
 *     console.log("다른 웹뷰에서 메시지 수신:", message);
 *
 *     // React Query 캐시 무효화
 *     if (message.type === "post:create") {
 *       queryClient.invalidateQueries(["posts"]);
 *     }
 *   });
 *
 *   return cleanup; // 컴포넌트 언마운트 시 리스너 제거
 * }, []);
 * ```
 */
export const setupBroadcastListener = (callback: (message: BroadcastMessage) => void): (() => void) => {
  const channel = getBroadcastChannel();
  if (!channel) {
    // BroadcastChannel을 사용할 수 없는 환경에서는 빈 함수 반환
    return (): void => void 0;
  }

  const messageHandler = (event: MessageEvent<BroadcastMessage>) => {
    if (process.env.NODE_ENV === "development") {
      console.info("[BroadcastChannel] 메시지 수신:", event.data);
    }

    callback(event.data);
  };

  channel.addEventListener("message", messageHandler);

  // 리스너 제거 함수 반환
  return () => {
    channel?.removeEventListener("message", messageHandler);
  };
};

/**
 * BroadcastChannel을 닫습니다.
 *
 * @description
 * 앱 종료 시 정리용으로 사용합니다.
 * 일반적으로 직접 호출할 필요는 없습니다.
 *
 * ⚠️ 싱글톤 채널을 닫고 null로 교체하므로, 이미 마운트된 `useWebViewBroadcast` 구독자들은
 * 재구독되지 않고 **조용히 메시지 수신을 멈춥니다** (이후 setupBroadcastListener를 새로
 * 호출하는 쪽만 새 채널을 받습니다). 컴포넌트 단위 useEffect 클린업에서 호출하지 말고,
 * 더 이상 구독이 필요 없는 앱 전역 시점에서 정말 한 번만 호출하세요.
 *
 * @example
 * ```ts
 * // 앱 최상위 로그아웃/종료 핸들러 — 이후 브로드캐스트 구독이 남지 않는 시점에서만
 * const handleAppLogout = () => {
 *   broadcastLogout();
 *   closeBroadcastChannel();
 * };
 * ```
 */
export const closeBroadcastChannel = (): void => {
  if (broadcastChannel) {
    try {
      broadcastChannel.close();
      broadcastChannel = null;
    } catch (error) {
      console.error("[BroadcastChannel] 채널 닫기 실패:", error);
    }
  }
};

/**
 * 로그아웃 이벤트를 다른 웹뷰에 브로드캐스트합니다.
 *
 * @description
 * 다른 웹뷰들이 로그아웃 처리를 할 수 있도록 알립니다.
 *
 * @example
 * ```ts
 * const handleLogout = () => {
 *   broadcastLogout(); // 다른 웹뷰에 알림
 *   // ... 로컬 로그아웃 처리
 * };
 * ```
 */
export const broadcastLogout = (): boolean => {
  return broadcastToOtherWebViews({
    type: "logout",
    timestamp: Date.now(),
  });
};

export {};
