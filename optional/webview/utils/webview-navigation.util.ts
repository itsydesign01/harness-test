/**
 * 웹뷰 네비게이션 유틸리티
 *
 * @description
 * 웹뷰 닫기, 네이티브 화면 이동 등 네비게이션 관련 브릿지 함수를 제공합니다.
 */

import { postIosBridgeMessage } from "./ios-bridge-common.util";
import { isWebView } from "./is-web-view.util";

/**
 * 브릿지 액션 디스패치 (공통 패턴)
 *
 * @description
 * Android → iOS → fallback 순서로 브릿지 호출을 시도합니다.
 * 모든 브릿지 함수에서 반복되는 플랫폼 분기 로직을 통합합니다.
 *
 * 반환값은 "동작이 실제로 수행되었는가"를 의미합니다.
 * 웹 환경에서 web fallback을 주지 않으면 아무 것도 하지 않으므로 false입니다.
 */
export const dispatchBridge = (options: {
  android?: () => boolean;
  ios?: () => boolean;
  web?: () => void;
}): boolean => {
  if (!isWebView()) {
    if (!options.web) {
      return false;
    }
    options.web();
    return true;
  }

  // Android 우선 시도 (iOS 환경에서 Android 호출 방지는 callAndroidBridge가 처리)
  if (options.android?.()) {
    return true;
  }

  // iOS 시도
  if (options.ios?.()) {
    return true;
  }

  // 모든 브릿지 실패 시 웹 fallback
  options.web?.();
  return false;
};

/**
 * Android 브릿지 호출 헬퍼
 *
 * @description
 * dispatchBridge의 android 콜백은 이 헬퍼를 거쳐야 "iOS 환경에서는 Android Bridge를
 * 호출하지 않는다"는 모듈 계약이 지켜집니다 — 두 브릿지가 동시에 노출되는
 * 하이브리드/디버그 웹뷰에서 iOS를 우선합니다.
 */
export const callAndroidBridge = (method: string, fn: () => void): boolean => {
  // iOS 환경에서는 Android Bridge 호출하지 않음
  if (window.webkit?.messageHandlers?.iosBridge) {
    return false;
  }

  try {
    fn();
    console.info(`[${method}] Android Bridge 호출 성공`);
    return true;
  } catch (error) {
    console.error(`[${method}] Android Bridge 호출 오류:`, error);
    return false;
  }
};

/**
 * 웹뷰 닫기
 *
 * @description
 * 네이티브 앱의 웹뷰를 닫습니다.
 */
export const closeWebView = (): void => {
  if (!isWebView()) {
    return;
  }

  dispatchBridge({
    android: () => {
      const bridge = window.AndroidBridge;
      if (!bridge?.closeWebView) return false;
      return callAndroidBridge("closeWebView", () => bridge?.closeWebView());
    },
    ios: () => {
      if (window.IOSBridge?.closeWebView) {
        window.IOSBridge.closeWebView();
        return true;
      }
      return postIosBridgeMessage({ event: "closeWebView" }, "closeWebView");
    },
  });
};

/**
 * 네이티브 화면 이동
 *
 * @param screenCode - 이동할 화면 코드 (프로젝트에서 정의)
 *
 * @example
 * ```ts
 * // 프로젝트별 화면 코드 상수 정의 권장
 * const SCREENS = { NOTIFICATIONS: "AD00401", SEARCH: "AL01301" } as const;
 * navigateToNativeScreen(SCREENS.NOTIFICATIONS);
 * ```
 */
export const navigateToNativeScreen = (screenCode: string): void => {
  if (!isWebView()) {
    return;
  }

  dispatchBridge({
    android: () => {
      const bridge = window.AndroidBridge;
      if (!bridge?.navigateToScreen) return false;
      return callAndroidBridge(`navigateToNativeScreen(${screenCode})`, () => bridge?.navigateToScreen(screenCode));
    },
    ios: () => {
      if (window.IOSBridge?.navigateToScreen) {
        window.IOSBridge.navigateToScreen(screenCode);
        return true;
      }
      return postIosBridgeMessage({ event: "navigateToScreen", screenCode }, `navigateToNativeScreen(${screenCode})`);
    },
  });
};
