/**
 * 웹뷰 설정 상수
 *
 * @description
 * 웹뷰 관련 타임아웃, 채널명 등 설정 값을 중앙 관리합니다.
 * 프로젝트에 맞게 값을 조정하세요.
 */

export const WEBVIEW_CONFIG = {
  /** iOS 브릿지 토큰 요청 타임아웃 (ms) */
  IOS_BRIDGE_TIMEOUT_MS: 8000,

  /** 카카오 SDK 로드 타임아웃 (ms) */
  KAKAO_SDK_TIMEOUT_MS: 10000,

  /** BroadcastChannel 채널 이름 */
  BROADCAST_CHANNEL_NAME: "app-webview-sync",
} as const;
