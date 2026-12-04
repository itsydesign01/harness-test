/**
 * 웹뷰 유틸리티 통합 export
 */

export {
  BridgeTimeoutError,
  getIosRefreshTokenCommon,
  getIosTokenCommon,
  postIosBridgeMessage,
} from "./ios-bridge-common.util";
export { setupIOSBridgeWrapper } from "./ios-bridge-wrapper.util";
export type { WebViewPlatform } from "./is-web-view.util";
export { detectWebViewPlatform, isWebView } from "./is-web-view.util";
export { setupNativeSearchBridge } from "./native-search.util";
export {
  openExternalLink,
  pageMove,
  privacyPolicyMove,
  socialChannelMove,
  termsServiceMove,
} from "./open-external-link.util";
export type { BroadcastMessage } from "./webview-broadcast-channel.util";
export {
  broadcastLogout,
  broadcastToOtherWebViews,
  closeBroadcastChannel,
  setupBroadcastListener,
} from "./webview-broadcast-channel.util";
export { WEBVIEW_CONFIG } from "./webview-config.util";
export { callAndroidBridge, closeWebView, dispatchBridge, navigateToNativeScreen } from "./webview-navigation.util";
export { getWebViewRefreshToken, getWebViewToken } from "./webview-token.util";
