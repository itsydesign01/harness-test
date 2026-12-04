/**
 * 웹뷰 프로바이더 및 컨텍스트
 *
 * @description
 * 웹뷰 환경 초기화 및 상태를 React Context로 제공합니다.
 * - iOS 브릿지 래퍼 설정 (window.IOSBridge)
 * - 웹뷰 환경에 따른 CSS 클래스 추가 (webview, android, ios)
 * - useWebView() 훅으로 플랫폼 정보 제공
 *
 * @usage
 * ```tsx
 * // src/app/providers/Providers.tsx — 기존 프로바이더 트리를 그대로 두고 가장 바깥에만 덧댄다.
 * // (MswProvider·QueryProvider·ThemeProvider·Toaster를 걷어내면 목킹·테마·토스트가 함께 사라진다.
 * //  전체 diff는 optional/webview/README.md 4단계 참고)
 * import { WebViewProvider } from "@/app/providers/webview";
 *
 * <WebViewProvider>
 *   <MswProvider>{/* …기존 트리 그대로… *\/}</MswProvider>
 * </WebViewProvider>
 *
 * // 컴포넌트에서 사용
 * import { useWebView } from "@/app/providers/webview";
 *
 * function MyComponent() {
 *   const { isWebView, platform } = useWebView();
 *   if (!isWebView) return <WebOnlyUI />;
 *   return <WebViewUI platform={platform} />;
 * }
 * ```
 */

"use client";

import { createContext, type ReactNode, useContext, useEffect, useMemo, useSyncExternalStore } from "react";

import { setupIOSBridgeWrapper } from "@/shared/utils/webview/ios-bridge-wrapper.util";
import {
  detectWebViewPlatform,
  isWebView as checkIsWebView,
  type WebViewPlatform,
} from "@/shared/utils/webview/is-web-view.util";

interface WebViewContextValue {
  /** 현재 웹뷰 환경인지 여부 */
  isWebView: boolean;
  /** 플랫폼 ("android" | "ios" | "web") */
  platform: WebViewPlatform;
  /** 브릿지 초기화 완료 여부 */
  isBridgeReady: boolean;
}

const WebViewContext = createContext<WebViewContextValue>({
  isWebView: false,
  platform: "web",
  isBridgeReady: false,
});

interface WebViewProviderProps {
  children: ReactNode;
}

/**
 * isWebView·platform 스냅샷 구독 — 브릿지 주입 여부는 페이지 수명 동안 불변이라 알림이 없는 no-op 구독으로 충분하다.
 * 서버 스냅샷(false·"web") → 클라 스냅샷 실측으로, hydration 불일치 없이 클라이언트에서 실제 값이 반영된다.
 */
const subscribeToNothing = () => () => undefined;
const getServerIsWebView = () => false;
const getServerPlatform = (): WebViewPlatform => "web";

/**
 * 브릿지 준비 상태 (모듈 레벨 외부 스토어)
 *
 * 렌더에서 파생하면 안 된다 — isBridgeReady는 setupIOSBridgeWrapper()가 실제로 실행돼
 * window.IOSBridge가 존재할 때만 true여야 하는데, React는 자식 이펙트를 부모 이펙트보다 먼저
 * 실행하므로 렌더에서 파생하면 자식이 래퍼 설치 전에 true를 보게 된다.
 * window에 설치되는 브릿지는 React 밖의 상태이므로 외부 스토어로 두고, 프로바이더의 effect가
 * 설치를 마친 뒤 markBridgeReady()로 표시한다 (한 번 설치된 브릿지는 유지되므로 리셋하지 않는다).
 *
 * 페이지 수명 싱글톤이라 Vitest에서는 같은 파일의 여러 it()이 이 모듈 인스턴스를 공유한다 —
 * 브릿지 준비 전/후 두 상태를 모두 검증하는 테스트를 쓰려면 vi.resetModules() 후 동적
 * import로 매 테스트마다 모듈을 새로 얻어야 한다.
 */
let bridgeReady = false;
const bridgeReadyListeners = new Set<() => void>();

const subscribeBridgeReady = (listener: () => void) => {
  bridgeReadyListeners.add(listener);
  return () => {
    bridgeReadyListeners.delete(listener);
  };
};

const getBridgeReady = () => bridgeReady;
const getServerBridgeReady = () => false;

const markBridgeReady = () => {
  if (bridgeReady) return;
  bridgeReady = true;
  bridgeReadyListeners.forEach((listener) => listener());
};

/**
 * 웹뷰 환경 초기화 프로바이더
 */
export const WebViewProvider = ({ children }: WebViewProviderProps) => {
  const isBridgeReady = useSyncExternalStore(subscribeBridgeReady, getBridgeReady, getServerBridgeReady);
  const isWebView = useSyncExternalStore(subscribeToNothing, checkIsWebView, getServerIsWebView);
  const platformSnapshot = useSyncExternalStore(subscribeToNothing, detectWebViewPlatform, getServerPlatform);

  // 웹뷰 환경이 아니면 브릿지 객체가 있어도 "web"으로 취급 (기존 effect 기반 동작과 동일)
  const platform = isWebView ? platformSnapshot : "web";

  useEffect(() => {
    if (!checkIsWebView()) {
      return;
    }

    const detectedPlatform = detectWebViewPlatform();

    // HTML에 웹뷰 클래스 추가
    document.documentElement.classList.add("webview");

    if (detectedPlatform === "android") {
      document.documentElement.classList.add("android");
      console.info("[WebViewProvider] Android 웹뷰 환경 감지");
      markBridgeReady();
    } else if (detectedPlatform === "ios") {
      document.documentElement.classList.add("ios");
      console.info("[WebViewProvider] iOS 웹뷰 환경 감지");

      // iOS 브릿지 래퍼 설정
      setupIOSBridgeWrapper();
      markBridgeReady();
    }

    return () => {
      document.documentElement.classList.remove("webview", "android", "ios");
    };
  }, []);

  const contextValue = useMemo<WebViewContextValue>(
    () => ({ isWebView, platform, isBridgeReady }),
    [isWebView, platform, isBridgeReady]
  );

  return <WebViewContext.Provider value={contextValue}>{children}</WebViewContext.Provider>;
};

/**
 * 웹뷰 컨텍스트 훅
 *
 * @returns 웹뷰 환경 정보 (isWebView, platform, isBridgeReady)
 *
 * @example
 * ```tsx
 * const { isWebView, platform, isBridgeReady } = useWebView();
 *
 * if (isWebView && platform === "ios") {
 *   // iOS 웹뷰 전용 처리
 * }
 * ```
 */
export const useWebView = (): WebViewContextValue => {
  return useContext(WebViewContext);
};
