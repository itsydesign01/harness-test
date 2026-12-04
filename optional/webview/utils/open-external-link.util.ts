/**
 * 외부 링크 처리 유틸리티
 *
 * @description
 * 웹뷰 환경에서 외부 링크, 소셜 채널, 페이지 이동 등을 처리합니다.
 * 웹뷰가 아닌 환경에서는 window.open()으로 새 탭을 엽니다.
 */

import { postIosBridgeMessage } from "./ios-bridge-common.util";
import { callAndroidBridge, dispatchBridge } from "./webview-navigation.util";

const isClient = typeof window !== "undefined";

/** 네이티브 브릿지로 전달 가능한 스킴 — javascript:·data:·intent: 등 임의 스킴 차단 */
const ALLOWED_URL_PROTOCOLS = ["http:", "https:"];

/**
 * URL 유효성 검증 (허용 스킴 검사 포함)
 */
const isValidUrl = (url: string, label: string): boolean => {
  try {
    const { protocol } = new URL(url);

    if (!ALLOWED_URL_PROTOCOLS.includes(protocol)) {
      console.warn(`[${label}] 허용되지 않은 URL 스킴입니다: ${protocol}`);
      return false;
    }

    return true;
  } catch (error) {
    console.warn(`[${label}] Invalid URL provided.`, error);
    return false;
  }
};

/**
 * window.open()으로 새 탭 열기 — opener 차단은 noopener 옵션이 담당한다
 * (noopener 지정 시 window.open 반환값은 스펙상 항상 null이라 opener를 직접 만질 수 없다)
 */
const openWithWindow = (url: string) => {
  window.open(url, "_blank", "noopener,noreferrer");
};

/**
 * 외부 링크 열기
 *
 * @param rawUrl - 열 URL
 *
 * @description
 * - 웹뷰 환경: 네이티브 브라우저로 링크 열기
 * - 웹 환경: window.open()으로 새 탭 열기
 */
export const openExternalLink = (rawUrl: string) => {
  if (!isClient) return;

  const url = rawUrl.trim();
  if (!url || !isValidUrl(url, "openExternalLink")) return;

  dispatchBridge({
    android: () => {
      const bridge = window.AndroidBridge;
      if (!bridge?.openExternal) return false;
      return callAndroidBridge("openExternalLink", () => bridge?.openExternal(url));
    },
    ios: () => postIosBridgeMessage({ event: "openExternal", url }, "openExternalLink"),
    web: () => openWithWindow(url),
  });
};

/**
 * 소셜 채널 이동 (인스타그램, 유튜브 등)
 *
 * @param rawUrl - 이동할 URL
 *
 * @description
 * - 웹뷰 환경: 네이티브 앱으로 소셜 채널 열기
 * - 웹 환경: window.open()으로 새 탭 열기
 */
export const socialChannelMove = (rawUrl: string) => {
  if (!isClient) return;

  const url = rawUrl.trim();
  if (!url || !isValidUrl(url, "socialChannelMove")) return;

  dispatchBridge({
    android: () => {
      const bridge = window.AndroidBridge;
      if (!bridge?.socialChannelMove) return false;
      return callAndroidBridge("socialChannelMove", () => bridge?.socialChannelMove(url));
    },
    ios: () => postIosBridgeMessage({ event: "socialChannelMove", url }, "socialChannelMove"),
    web: () => openWithWindow(url),
  });
};

/**
 * 네이티브 앱 내 페이지 이동
 *
 * @param rawUrl - 이동할 URL
 * @returns 성공 여부
 *
 * @description
 * 웹뷰 환경에서만 작동합니다.
 */
export const pageMove = (rawUrl: string): boolean => {
  if (!isClient) return false;

  const url = rawUrl.trim();
  if (!url || !isValidUrl(url, "pageMove")) return false;

  return dispatchBridge({
    android: () => {
      const bridge = window.AndroidBridge;
      if (!bridge?.pageMove) return false;
      return callAndroidBridge("pageMove", () => bridge?.pageMove(url));
    },
    ios: () => postIosBridgeMessage({ event: "pageMove", url }, "pageMove"),
  });
};

/**
 * 개인정보처리방침 페이지 이동
 *
 * @param fallbackUrl - 웹 환경에서 사용할 URL
 */
export const privacyPolicyMove = (fallbackUrl: string) => {
  if (!isClient) return;

  dispatchBridge({
    android: () => {
      const bridge = window.AndroidBridge;
      if (!bridge?.privacyPolicyMove) return false;
      return callAndroidBridge("privacyPolicyMove", () => bridge?.privacyPolicyMove());
    },
    ios: () => postIosBridgeMessage({ event: "privacyPolicyMove" }, "privacyPolicyMove"),
    web: () => openWithWindow(fallbackUrl),
  });
};

/**
 * 이용약관 페이지 이동
 *
 * @param fallbackUrl - 웹 환경에서 사용할 URL
 */
export const termsServiceMove = (fallbackUrl: string) => {
  if (!isClient) return;

  dispatchBridge({
    android: () => {
      const bridge = window.AndroidBridge;
      if (!bridge?.termsServiceMove) return false;
      return callAndroidBridge("termsServiceMove", () => bridge?.termsServiceMove());
    },
    ios: () => postIosBridgeMessage({ event: "termsServiceMove" }, "termsServiceMove"),
    web: () => openWithWindow(fallbackUrl),
  });
};
