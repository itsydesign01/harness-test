/**
 * 웹뷰 환경 감지 유틸리티
 *
 * @description
 * 현재 환경이 네이티브 앱의 WebView인지, 어느 플랫폼 브릿지가 주입됐는지 판별합니다.
 * 판별 기준은 `detectWebViewPlatform()` 하나가 정본입니다 — `isWebView()`와
 * WebViewProvider의 플랫폼 감지가 이 함수를 공유하므로 두 판정이 어긋나지 않습니다.
 */

/** 브릿지 주입 여부로 판별한 플랫폼 */
export type WebViewPlatform = "android" | "ios" | "web";

/**
 * 브릿지 주입 여부로 현재 플랫폼을 판별합니다.
 *
 * @description
 * 레거시 브릿지(window.Android.openExternal / webkit.messageHandlers.openExternal)와
 * 신규 브릿지(AndroidBridge / iosBridge)를 모두 인식하며, Android를 먼저 검사합니다.
 *
 * @returns "android" | "ios" | 브릿지가 없으면 "web"
 */
export const detectWebViewPlatform = (): WebViewPlatform => {
  if (typeof window === "undefined") {
    return "web";
  }

  // Android WebView 확인 (기존 Android 또는 새로운 AndroidBridge)
  if (window.Android?.openExternal || window.AndroidBridge?.getToken) {
    return "android";
  }

  // iOS WebView 확인 (기존 openExternal 또는 새로운 iosBridge)
  if (window.webkit?.messageHandlers?.openExternal || window.webkit?.messageHandlers?.iosBridge) {
    return "ios";
  }

  return "web";
};

/**
 * 현재 환경이 네이티브 앱의 WebView인지 확인합니다.
 *
 * @returns WebView 환경이면 true, 브라우저 환경이면 false
 *
 * @example
 * if (isWebView()) {
 *   console.log("웹뷰 환경입니다");
 * } else {
 *   console.log("웹 브라우저 환경입니다");
 * }
 */
export const isWebView = (): boolean => detectWebViewPlatform() !== "web";
