/**
 * Axios 웹뷰 토큰 전략
 *
 * @description
 * 네이티브 앱 웹뷰에서 브릿지를 통해 토큰을 가져오는 `TokenStrategy` 구현입니다.
 * 인터셉터 배선(401 갱신 래치·대기열·재진입 마커·오리진 가드)은 정본
 * [src/shared/lib/axios.ts](../../../src/shared/lib/axios.ts)의 `setupAuthInterceptor`가
 * 이미 갖고 있으므로 이 파일은 **웹뷰 고유 부분만** 담습니다.
 *
 * 웹 환경 전략(`webTokenStrategy`)도 정본에서 그대로 가져다 씁니다 — 복제하지 않습니다.
 *
 * @usage
 * ```ts
 * // src/shared/lib/axios.ts 맨 아래 배선 한 줄만 교체한다
 * import { getTokenStrategy } from "@/shared/lib/axios-webview";
 *
 * setupAuthInterceptor(axiosInstance, getTokenStrategy(webTokenStrategy));
 * ```
 *
 * ⚠️ `webViewTokenStrategy.refreshAccessToken()`은 기본적으로 에러를 던집니다.
 *    프로젝트의 토큰 갱신 API에 맞게 반드시 구현하세요.
 */

// 정본에서 가져오는 것은 **타입뿐**이다. 값을 import하면 정본이 이 파일을 import하는 순간
// 런타임 순환이 생기고, 진입 순서에 따라 부팅이 TDZ ReferenceError로 죽는다.
// 웹 전략은 정본이 `getTokenStrategy(webTokenStrategy)`로 넘겨준다.
import type { TokenStrategy } from "@/shared/lib/axios";
import { BridgeTimeoutError } from "@/shared/utils/webview/ios-bridge-common.util";
import { isWebView } from "@/shared/utils/webview/is-web-view.util";
import { getWebViewRefreshToken, getWebViewToken } from "@/shared/utils/webview/webview-token.util";

/**
 * 웹뷰 토큰 전략
 *
 * @description
 * 네이티브 앱 브릿지를 통해 토큰을 가져오고 갱신합니다.
 *
 * `refreshAccessToken()`은 프로젝트의 갱신 API에 맞게 직접 구현해야 합니다 —
 * 구현 예시와 필요한 import는 아래 본문의 TODO 주석에 있습니다.
 */
export const webViewTokenStrategy: TokenStrategy = {
  getAccessToken: async () => {
    // 인터셉터는 전략별 실패 원인을 판별하지 않는다 — 브릿지 실패는 여기서 흡수하고 null을 돌려준다.
    try {
      return await getWebViewToken();
    } catch (error) {
      if (error instanceof BridgeTimeoutError) {
        console.warn("[WebViewTokenStrategy] 브릿지 토큰 요청 타임아웃, 토큰 없이 요청합니다.");
      } else {
        console.error("[WebViewTokenStrategy] 토큰 획득 오류:", error);
      }
      return null;
    }
  },

  refreshAccessToken: async () => {
    const refreshToken = await getWebViewRefreshToken();

    if (!refreshToken) {
      console.warn("[WebViewTokenStrategy] refreshToken을 가져올 수 없습니다.");
      return null;
    }

    // TODO: 프로젝트의 토큰 갱신 API에 맞게 아래 코드를 교체하세요.
    // 아래 예시를 쓰려면 파일 상단에 이 import들을 함께 추가해야 합니다(현재 스코프에 없습니다):
    //   import axios from "axios";
    //   import { REQUEST_TIMEOUT_MS } from "@/shared/lib/axios";
    //   import { API_BASE_URL, API_ENDPOINTS } from "@/shared/constants";
    // 단 REQUEST_TIMEOUT_MS는 정본의 **값** import라 런타임 순환을 만듭니다 —
    // 이 파일에 상수를 직접 정의하거나 axios 기본 timeout을 쓰는 편이 안전합니다.
    //
    // const { data } = await axios.post(
    //   `${API_BASE_URL}${API_ENDPOINTS.AUTH.REFRESH}`,
    //   { refreshToken },
    //   { timeout: 10000 }
    // );
    // return data.data.accessToken;

    throw new Error(
      "[WebViewTokenStrategy] refreshAccessToken()이 구현되지 않았습니다. " +
        "프로젝트의 토큰 갱신 API에 맞게 이 함수를 구현하세요. " +
        "(optional/webview/lib/axios-webview.ts 참조)"
    );
  },

  onRefreshFailure: () => {
    // 웹뷰에서 토큰 갱신 실패 시 웹뷰 닫기 또는 네이티브 로그인으로 이동
    // 프로젝트에 맞게 수정하세요. (closeWebView() 등)
    console.error("[WebViewTokenStrategy] 토큰 갱신 실패. 네이티브 앱에서 재인증이 필요합니다.");
  },
};

/**
 * 환경에 따라 적절한 토큰 전략을 반환합니다.
 *
 * @param webStrategy 웹 환경에서 쓸 전략 — 정본의 `webTokenStrategy`(쿠키)를 넘깁니다.
 *   여기서 직접 import하지 않고 인자로 받는 이유는 정본과의 런타임 순환을 막기 위해서입니다.
 *   쿠키 전략을 다른 저장소(localStorage 등)로 바꾸면 proxy.ts는 쿠키를 보고 인증됐다고
 *   판단하는데 요청에는 토큰이 실리지 않아 `/login` ↔ `/` 리다이렉트 루프가 발생합니다.
 */
export const getTokenStrategy = (webStrategy: TokenStrategy): TokenStrategy => {
  return isWebView() ? webViewTokenStrategy : webStrategy;
};
