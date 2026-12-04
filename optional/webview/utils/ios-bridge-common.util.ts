/**
 * iOS 브릿지 공통 유틸리티
 *
 * @description
 * iOS 브릿지 호출을 위한 공통 함수들을 제공합니다.
 * iOS WebKit messageHandlers를 통해 네이티브 앱과 통신합니다.
 */

import { WEBVIEW_CONFIG } from "./webview-config.util";

// iOS 브릿지 메시지 타입 (global.d.ts와 동일)
type IosBridgeMessage =
  | { event: string } // 기존 이벤트 (ready, closeWebView 등)
  | { event: "refreshToken" } // 리프레시 토큰 받기 이벤트
  | { event: "pageMove"; url: string } // 페이지 이동 이벤트
  | { event: "openExternal"; url: string } // 외부 링크 열기 이벤트
  | { event: "socialChannelMove"; url: string } // 소셜 채널 이동 이벤트
  | { event: "privacyPolicyMove" } // 개인정보처리방침 이동 이벤트
  | { event: "termsServiceMove" } // 이용약관 이동 이벤트
  | { event: "navigateToScreen"; screenCode: string }; // 네이티브 화면 이동 이벤트

// iOS 브릿지 응답 타입
type IosBridgeResponse = { token?: string; refreshToken?: string };

/**
 * iOS 브릿지 통신 타임아웃 에러
 *
 * @description
 * 네이티브 브릿지 응답이 지정된 시간 내에 도착하지 않을 때 발생합니다.
 * 앱 백그라운드 전환, 콜드 스타트 지연 등의 상황에서 발생할 수 있습니다.
 */
export class BridgeTimeoutError extends Error {
  constructor(operation: string, timeoutMs: number) {
    super(`[${operation}] iOS Bridge 응답 타임아웃 (${timeoutMs}ms)`);
    this.name = "BridgeTimeoutError";
  }
}

/**
 * 브릿지 토큰 응답으로 신뢰할 수 있는 message 이벤트인지 검사
 *
 * @description
 * 네이티브는 웹뷰 페이지 컨텍스트에서 window.postMessage를 호출하므로 발신자가 window 자신이다.
 * 하위 iframe·opener 등 제3의 프레임이 임의 토큰을 주입하지 못하도록 발신자와 origin을 함께 확인한다.
 */
const isTrustedBridgeMessage = (event: MessageEvent): boolean =>
  event.source === window && event.origin === window.location.origin;

/**
 * iOS 브릿지에 메시지 전송
 *
 * @param payload - 전송할 메시지 객체
 * @param label - 로그 라벨
 * @returns 성공 여부
 *
 * @description
 * 기존 webview-token.util.ts의 패턴을 유지:
 * - 브릿지가 없어도 로그는 항상 출력
 * - 직접 호출 방식 사용 (기존과 동일)
 */
export const postIosBridgeMessage = (payload: IosBridgeMessage, label: string): boolean => {
  try {
    if (!window.webkit?.messageHandlers?.iosBridge?.postMessage) {
      console.warn(`[${label}] iOS Bridge가 존재하지 않습니다.`);
      return false;
    }

    window.webkit.messageHandlers.iosBridge.postMessage(payload);
    console.info(`[${label}] iOS Bridge 호출 성공`, payload);
    return true;
  } catch (error) {
    console.error(`[${label}] iOS Bridge 호출 오류:`, error);
    return false;
  }
};

/**
 * iOS 브릿지에서 토큰 가져오기 (공통 함수)
 *
 * @description
 * iOS 네이티브에서 토큰을 받는 방법:
 * 1. 네이티브가 window.postMessage({ token: "..." })를 호출하여 message 이벤트 발생
 * 2. 또는 네이티브가 window.receiveIosToken(token) 전역 함수를 직접 호출
 *
 * 현재는 message 이벤트 방식 사용 (기존 코드와 호환)
 *
 * @returns Promise<액세스 토큰> (없으면 null)
 */
export const getIosTokenCommon = (timeoutMs: number = WEBVIEW_CONFIG.IOS_BRIDGE_TIMEOUT_MS): Promise<string | null> => {
  return new Promise((resolve, reject) => {
    if (!window.webkit?.messageHandlers?.iosBridge) {
      console.warn("[getIosTokenCommon] iOS Bridge가 존재하지 않습니다.");
      resolve(null);
      return;
    }

    let isResolved = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined = undefined;

    // message 이벤트 리스너
    const messageHandler = (event: MessageEvent<IosBridgeResponse>) => {
      if (isResolved || !isTrustedBridgeMessage(event)) {
        return;
      }

      if (event.data?.token) {
        isResolved = true;
        window.removeEventListener("message", messageHandler);
        clearTimeout(timeoutId);
        console.info("[getIosTokenCommon] 토큰 수신 성공");
        resolve(event.data.token);
      }
    };

    try {
      // ready 이벤트 전송
      if (typeof window !== "undefined" && window.webkit?.messageHandlers?.iosBridge) {
        window.webkit.messageHandlers.iosBridge.postMessage?.({
          event: "ready",
        });
        console.info("[getIosTokenCommon] ready 이벤트 전송 완료. 토큰 응답 대기 중...");
      } else {
        console.warn("[getIosTokenCommon] 브릿지가 없어 ready 이벤트를 전송할 수 없습니다.");
        resolve(null);
        return;
      }

      // message 이벤트 리스너 등록
      window.addEventListener("message", messageHandler);
    } catch (error) {
      console.error("[getIosTokenCommon] iOS Bridge 호출 오류:", error);
      resolve(null);
      return;
    }

    // 타임아웃: 응답 없으면 BridgeTimeoutError로 reject
    timeoutId = setTimeout(() => {
      if (!isResolved) {
        isResolved = true;
        window.removeEventListener("message", messageHandler);
        reject(new BridgeTimeoutError("getIosTokenCommon", timeoutMs));
      }
    }, timeoutMs);
  });
};

/**
 * iOS 브릿지에서 refreshToken 가져오기 (공통 함수)
 *
 * @description
 * 401 에러 발생 시 refreshToken을 명시적으로 요청합니다.
 * iOS 네이티브가 window.postMessage({ refreshToken: "..." })를 호출하여 message 이벤트 발생
 *
 * @returns Promise<refreshToken> (없으면 null)
 */
export const getIosRefreshTokenCommon = (
  timeoutMs: number = WEBVIEW_CONFIG.IOS_BRIDGE_TIMEOUT_MS
): Promise<string | null> => {
  return new Promise((resolve, reject) => {
    if (!window.webkit?.messageHandlers?.iosBridge) {
      console.warn("[getIosRefreshTokenCommon] iOS Bridge가 존재하지 않습니다.");
      resolve(null);
      return;
    }

    let isResolved = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined = undefined;

    // message 이벤트 리스너
    const messageHandler = (event: MessageEvent<IosBridgeResponse>) => {
      if (isResolved || !isTrustedBridgeMessage(event)) {
        return;
      }

      // refreshToken 필드 확인
      if (event.data?.refreshToken) {
        isResolved = true;
        window.removeEventListener("message", messageHandler);
        clearTimeout(timeoutId);
        console.info("[getIosRefreshTokenCommon] refreshToken 수신 성공");
        resolve(event.data.refreshToken);
      }
    };

    try {
      // refreshToken 이벤트 전송
      if (typeof window !== "undefined" && window.webkit?.messageHandlers?.iosBridge) {
        window.webkit.messageHandlers.iosBridge.postMessage?.({
          event: "refreshToken",
        });
        console.info("[getIosRefreshTokenCommon] refreshToken 이벤트 전송 완료. 응답 대기 중...");
      } else {
        console.warn("[getIosRefreshTokenCommon] 브릿지가 없어 refreshToken 이벤트를 전송할 수 없습니다.");
        resolve(null);
        return;
      }

      // message 이벤트 리스너 등록
      window.addEventListener("message", messageHandler);
    } catch (error) {
      console.error("[getIosRefreshTokenCommon] iOS Bridge 호출 오류:", error);
      resolve(null);
      return;
    }

    // 타임아웃: 응답 없으면 BridgeTimeoutError로 reject
    timeoutId = setTimeout(() => {
      if (!isResolved) {
        isResolved = true;
        window.removeEventListener("message", messageHandler);
        reject(new BridgeTimeoutError("getIosRefreshTokenCommon", timeoutMs));
      }
    }, timeoutMs);
  });
};
