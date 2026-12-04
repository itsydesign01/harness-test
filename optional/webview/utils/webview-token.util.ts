/**
 * 웹뷰 토큰 관리 유틸리티
 *
 * @description
 * Android/iOS 웹뷰 환경에서 브릿지를 통해 토큰을 가져오고 관리합니다.
 * 통합된 인터페이스로 양쪽 플랫폼을 지원합니다.
 */

import { getIosRefreshTokenCommon, getIosTokenCommon } from "./ios-bridge-common.util";
import { isWebView } from "./is-web-view.util";

/**
 * Android 브릿지에서 토큰 가져오기
 */
const getAndroidToken = (): string | null => {
  try {
    const token = window.AndroidBridge?.getToken?.();
    return token || null;
  } catch (error) {
    console.error("[getWebViewToken] Android Bridge 호출 오류:", error);
    return null;
  }
};

/**
 * iOS 브릿지에서 토큰 가져오기
 */
const getIosToken = (): Promise<string | null> => {
  return getIosTokenCommon();
};

/**
 * Android 브릿지에서 refreshToken 가져오기
 */
const getAndroidRefreshToken = (): string | null => {
  try {
    const token = window.AndroidBridge?.getRefreshToken?.();
    return token || null;
  } catch (error) {
    console.error("[getWebViewRefreshToken] Android Bridge 호출 오류:", error);
    return null;
  }
};

/**
 * iOS 브릿지에서 refreshToken 가져오기
 */
const getIosRefreshToken = (): Promise<string | null> => {
  return getIosRefreshTokenCommon();
};

/**
 * 웹뷰 환경에서 브릿지를 통해 액세스 토큰을 가져옵니다.
 *
 * @returns Promise<액세스 토큰> (없으면 null)
 *
 * @description
 * - 웹뷰가 아니면 null 반환
 * - Android: window.AndroidBridge.getToken() 동기 호출
 * - iOS: window.webkit.messageHandlers.iosBridge.postMessage({ event: "ready" })
 *        후 message 이벤트로 비동기 응답 수신
 */
export const getWebViewToken = async (): Promise<string | null> => {
  if (!isWebView()) {
    return null;
  }

  if (window.AndroidBridge?.getToken) {
    return getAndroidToken();
  }

  if (window.IOSBridge?.getToken) {
    return await window.IOSBridge.getToken();
  }

  if (window.webkit?.messageHandlers?.iosBridge) {
    return await getIosToken();
  }

  return null;
};

/**
 * 웹뷰 환경에서 브릿지를 통해 refreshToken을 가져옵니다.
 *
 * @returns Promise<refreshToken> (없으면 null)
 *
 * @description
 * - 웹뷰가 아니면 null 반환
 * - Android: window.AndroidBridge.getRefreshToken() 동기 호출
 * - iOS: window.webkit.messageHandlers.iosBridge.postMessage({ event: "refreshToken" })
 *        후 message 이벤트로 비동기 응답 수신
 * - 401 에러 발생 시 사용
 */
export const getWebViewRefreshToken = async (): Promise<string | null> => {
  if (!isWebView()) {
    return null;
  }

  if (window.AndroidBridge?.getRefreshToken) {
    return getAndroidRefreshToken();
  }

  if (window.IOSBridge?.getRefreshToken) {
    return await window.IOSBridge.getRefreshToken();
  }

  if (window.webkit?.messageHandlers?.iosBridge) {
    return await getIosRefreshToken();
  }

  return null;
};
