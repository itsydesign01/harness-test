/**
 * iOS 브릿지 래퍼 유틸리티
 *
 * @description
 * Android와 동일한 인터페이스로 iOS 브릿지를 사용할 수 있도록 래퍼를 제공합니다.
 * window.IOSBridge 객체를 생성하여 Android의 window.AndroidBridge와 동일한 방식으로 사용 가능합니다.
 */

import { getIosRefreshTokenCommon, getIosTokenCommon, postIosBridgeMessage } from "./ios-bridge-common.util";

/**
 * iOS 브릿지 래퍼 초기화
 *
 * @description
 * Android와 동일한 인터페이스로 iOS 브릿지를 사용할 수 있도록 window.IOSBridge를 설정합니다.
 * WebViewProvider에서 앱 초기화 시 호출됩니다.
 */
export const setupIOSBridgeWrapper = (): void => {
  if (typeof window === "undefined") {
    return;
  }

  // iOS WebKit 브릿지가 없으면 래퍼를 만들지 않음
  if (!window.webkit?.messageHandlers?.iosBridge) {
    return;
  }

  // 이미 래퍼가 설정되어 있으면 중복 설정 방지
  if (window.IOSBridge) {
    return;
  }

  // iOS 브릿지 래퍼 객체 생성
  window.IOSBridge = {
    getToken: (): Promise<string | null> => {
      return getIosTokenCommon();
    },

    getRefreshToken: (): Promise<string | null> => {
      return getIosRefreshTokenCommon();
    },

    closeWebView: (): void => {
      postIosBridgeMessage({ event: "closeWebView" }, "IOSBridge.closeWebView");
    },

    navigateToScreen: (screenCode: string): void => {
      postIosBridgeMessage({ event: "navigateToScreen", screenCode }, `IOSBridge.navigateToScreen(${screenCode})`);
    },

    openExternal: (url: string): void => {
      postIosBridgeMessage({ event: "openExternal", url }, "IOSBridge.openExternal");
    },

    socialChannelMove: (url: string): void => {
      postIosBridgeMessage({ event: "socialChannelMove", url }, "IOSBridge.socialChannelMove");
    },

    pageMove: (url: string): void => {
      postIosBridgeMessage({ event: "pageMove", url }, "IOSBridge.pageMove");
    },

    privacyPolicyMove: (): void => {
      postIosBridgeMessage({ event: "privacyPolicyMove" }, "IOSBridge.privacyPolicyMove");
    },

    termsServiceMove: (): void => {
      postIosBridgeMessage({ event: "termsServiceMove" }, "IOSBridge.termsServiceMove");
    },
  };
};
