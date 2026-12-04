/**
 * Axios 인스턴스 설정 (쿠키 기반 인증)
 *
 * @description
 * API 요청을 위한 기본 Axios 설정을 정의합니다.
 * 토큰 획득·갱신은 `TokenStrategy`가 담당하고, 인터셉터는 전략을 호출하기만 합니다.
 * 기본 배선은 쿠키 전략(`webTokenStrategy`)입니다.
 *
 * ## 인증 흐름
 * ```
 * 요청 → Request Interceptor → strategy.getAccessToken() → Authorization 헤더 첨부
 * 401 → Response Interceptor → strategy.refreshAccessToken()
 *   → 성공 → 대기열 처리 + 원래 요청 재시도
 *   → 실패 → strategy.onRefreshFailure()
 * ```
 *
 * ⚠️ 이 인스턴스는 **브라우저 전용**입니다.
 * - `API_BASE_URL`이 상대 경로(`/api/v1`)일 수 있어 서버에서 호출하면 `ERR_INVALID_URL`로 실패합니다.
 * - 토큰을 `document.cookie`에서만 읽으므로 서버에서는 Authorization 헤더가 비어 401이 됩니다.
 * - Server Component/Route Handler에서는 [server-fetch.ts](./server-fetch.ts)의 `serverFetch`를 쓰세요
 *   (절대 URL 확정 + `await cookies()` 토큰 부착을 담당합니다).
 *
 * 📱 웹뷰 환경 지원 (선택적):
 * `optional/webview/`의 `axios-webview.ts`를 복사하면 `getTokenStrategy(webTokenStrategy)`가
 * 환경에 따라 웹뷰/웹 전략을 골라줍니다. 이 파일에서 바꿀 것은 맨 아래 배선 한 줄뿐입니다.
 * 절차는 `optional/webview/README.md`를 참고하세요.
 */

import axios, { type AxiosError, type AxiosInstance, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";

import { env } from "@/shared/config/env";
import { API_BASE_URL, API_ENDPOINTS, AUTH_COOKIE_KEYS, AUTH_REDIRECT_PARAM, ROUTES } from "@/shared/constants";
import { useAuthStore } from "@/shared/stores";
import type { ApiError } from "@/shared/types";
import { AUTH_COOKIE_TTL_DAYS, deleteAllAuthCookies, getCookie, setCookie } from "@/shared/utils/cookie.util";
import { isAxiosError, isNetworkError } from "@/shared/utils/error.util";

/** 갱신 후 재시도된 요청을 표시하는 마커 — 재시도 요청이 다시 401을 받아도 갱신을 반복하지 않는다. */
interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

/**
 * 요청 타임아웃(ms)
 *
 * 인터셉터 재진입을 피하려 전역 axios를 쓰는 갱신 요청에도 동일하게 적용한다.
 * 전역 axios는 인스턴스 timeout을 물려받지 않으므로(기본 0 = 무제한) 갱신 요청에 직접 명시해야 한다.
 * 명시하지 않으면 응답이 오지 않을 때 갱신 래치가 고착되고 대기열이 영원히 pending 된다.
 */
export const REQUEST_TIMEOUT_MS = 10000;

/** basePath 배포(`NEXT_PUBLIC_BASE_PATH=/app`) 대응 — window.location에는 Next가 basePath를 붙여주지 않는다. */
const BASE_PATH = env.NEXT_PUBLIC_BASE_PATH;

/**
 * 토큰 전략 인터페이스
 *
 * @description
 * 인터셉터가 토큰 획득·갱신·실패 처리를 위임하는 지점입니다.
 * 웹(쿠키)과 웹뷰(네이티브 브릿지)가 같은 인터셉터를 공유하면서 토큰 출처만 달리하기 위한 경계입니다.
 *
 * `getAccessToken()`은 실패를 스스로 삼키고 `null`을 반환해야 합니다 — 인터셉터는 토큰을 못 얻으면
 * 헤더 없이 요청을 보낼 뿐이며, 전략별 실패 원인(브릿지 타임아웃 등)을 판별하지 않습니다.
 */
export interface TokenStrategy {
  /** 현재 액세스 토큰 가져오기 (실패 시 null) */
  getAccessToken(): Promise<string | null>;
  /** 토큰 갱신 — 새 액세스 토큰 반환, 갱신 불가면 null */
  refreshAccessToken(): Promise<string | null>;
  /** 토큰 갱신 실패 시 처리 (로그아웃, 리다이렉트 등) */
  onRefreshFailure(): void;
}

/**
 * 로그인 페이지로 하드 내비게이션합니다.
 *
 * 인터셉터에서는 next/navigation을 쓸 수 없어 window.location을 쓰지만,
 * 이 경로에는 basePath가 자동으로 붙지 않으므로 직접 붙입니다.
 * 상대 경로 대입은 내부 페이지 이동으로 오인되므로(no-location-assign-relative-destination)
 * 같은 오리진 절대 URL을 만들어 의도된 하드 내비게이션임을 드러냅니다.
 * 돌아올 위치는 proxy.ts와 동일하게 `redirect` 쿼리로 넘깁니다(basePath 제외 경로).
 */
export const redirectToLogin = (): void => {
  const { pathname, search } = window.location;
  const appPath = BASE_PATH && pathname.startsWith(BASE_PATH) ? pathname.slice(BASE_PATH.length) || "/" : pathname;

  // 이미 로그인 페이지면 동일 URL 대입으로 새로고침만 반복되므로 건너뛴다
  if (appPath === ROUTES.AUTH.LOGIN) return;

  const redirect = encodeURIComponent(`${appPath}${search}`);
  window.location.href = new URL(
    `${BASE_PATH}${ROUTES.AUTH.LOGIN}?${AUTH_REDIRECT_PARAM}=${redirect}`,
    window.location.origin
  ).href;
};

/**
 * 요청 URL이 API 오리진에 속하는지 판별합니다.
 *
 * axios는 절대 URL이 오면 baseURL을 무시하고 해당 호스트로 요청하므로,
 * presigned URL 업로드처럼 인스턴스를 재사용하면 제3자 호스트에 토큰이 전송됩니다.
 */
export const isApiOriginRequest = (url: string | undefined): boolean => {
  // 상대 경로는 항상 baseURL 하위로 붙는다
  if (!url || !/^([a-z][a-z\d+\-.]*:)?\/\//i.test(url)) return true;
  if (typeof window === "undefined") return false;

  try {
    const requestOrigin = new URL(url, window.location.origin).origin;
    const apiOrigin = new URL(API_BASE_URL, window.location.origin).origin;
    return requestOrigin === apiOrigin;
  } catch {
    return false;
  }
};

// AxiosError.cause는 Error 타입만 허용하므로 catch로 들어온 unknown 값을 정규화한다
const toError = (value: unknown): Error => (value instanceof Error ? value : new Error(String(value)));

/**
 * 웹 환경 토큰 전략 (기본)
 *
 * @description
 * 쿠키를 토큰 저장소로 씁니다. 쿠키 이름의 정본은 `AUTH_COOKIE_KEYS`
 * ([auth.constant.ts](../constants/auth.constant.ts))입니다.
 * proxy.ts의 인증 게이트와 src/features/auth가 같은 쿠키를 읽으므로, 이 전략을 다른
 * 저장소(localStorage 등)로 바꾸면 프록시는 쿠키를 보고 인증됐다고 판단하는데 요청에는
 * 토큰이 실리지 않아 `/login` ↔ `/` 리다이렉트 루프가 발생합니다.
 */
export const webTokenStrategy: TokenStrategy = {
  getAccessToken: async () => getCookie(AUTH_COOKIE_KEYS.ACCESS_TOKEN),

  refreshAccessToken: async () => {
    const refreshToken = getCookie(AUTH_COOKIE_KEYS.REFRESH_TOKEN);

    // 토큰이 없으면 갱신 자체가 불가능하므로 곧바로 로그아웃 처리로 넘긴다
    if (!refreshToken) return null;

    const { data } = await axios.post(
      `${API_BASE_URL}${API_ENDPOINTS.AUTH.REFRESH}`,
      { refreshToken },
      { timeout: REQUEST_TIMEOUT_MS }
    );

    const newAccessToken = data.data.accessToken;

    // 응답이 200이어도 토큰이 없으면 실패로 처리 — "undefined" 쿠키 저장·Bearer undefined 재시도 차단
    if (!newAccessToken) {
      throw new Error("토큰 갱신 응답에 accessToken이 없습니다.");
    }

    setCookie(AUTH_COOKIE_KEYS.ACCESS_TOKEN, newAccessToken, AUTH_COOKIE_TTL_DAYS.ACCESS_TOKEN);

    // 회전된 리프레시 토큰이 있으면 함께 저장
    if (data.data.refreshToken) {
      setCookie(AUTH_COOKIE_KEYS.REFRESH_TOKEN, data.data.refreshToken, AUTH_COOKIE_TTL_DAYS.REFRESH_TOKEN);
    }

    return newAccessToken;
  },

  onRefreshFailure: () => {
    deleteAllAuthCookies();
    useAuthStore.getState().reset();
    redirectToLogin();
  },
};

/**
 * 전략 기반 인증 인터셉터를 인스턴스에 등록합니다.
 *
 * @description
 * 401 갱신 래치·대기열·재진입 마커를 포함한 인증 배선 전체가 여기 한 곳에 있습니다.
 * 갱신 상태(`isRefreshing`/`failedQueue`)는 인스턴스별로 격리되도록 클로저에 둡니다.
 *
 * 401 처리:
 * 1. 첫 401 → 갱신 시작 → 성공 시 대기열 + 원래 요청을 새 토큰으로 재시도
 * 2. 갱신 중 추가 401 → 대기열에 적재 → 갱신 완료 후 일괄 재시도 또는 일괄 실패
 * 3. 갱신 후 재시도한 요청이 또 401 → `_retry` 마커로 갱신 반복을 차단
 */
export const setupAuthInterceptor = (instance: AxiosInstance, strategy: TokenStrategy): void => {
  /**
   * 현재 토큰 갱신 중인지 여부 — 여러 요청이 동시에 401을 받아도 갱신은 한 번만 나간다.
   */
  let isRefreshing = false;

  /**
   * 갱신이 진행되는 동안 401을 받은 요청들의 대기열.
   * 갱신 성공 시 새 토큰으로 일괄 resolve, 실패 시 일괄 reject 한다.
   */
  let failedQueue: Array<{
    resolve: (token: string) => void;
    reject: (error: unknown) => void;
  }> = [];

  const processQueue = (error: unknown | null, token: string | null = null): void => {
    failedQueue.forEach((promise) => {
      if (error) {
        promise.reject(error);
      } else if (token) {
        promise.resolve(token);
      } else {
        // error도 token도 없으면 대기 Promise가 영원히 pending 되므로 명시적으로 실패 처리
        promise.reject(new Error("토큰 갱신 결과가 없습니다."));
      }
    });

    failedQueue = [];
  };

  /**
   * Request Interceptor
   * 전략에서 액세스 토큰을 받아 Authorization 헤더에 첨부합니다.
   * API 오리진 밖(절대 URL)으로 나가는 요청에는 첨부하지 않습니다.
   */
  instance.interceptors.request.use(
    async (config: InternalAxiosRequestConfig) => {
      // 호출부가 직접 지정한 Authorization은 덮어쓰지 않는다.
      // has()로 조회하는 이유: AxiosHeaders는 호출부가 쓴 대소문자를 그대로 보존하므로
      // `authorization`(소문자)으로 넘긴 헤더는 `.Authorization` 프로퍼티 접근으로 잡히지 않는다.
      if (config.headers?.has("Authorization")) return config;
      if (!isApiOriginRequest(config.url)) return config;

      const token = await strategy.getAccessToken();
      if (token && config.headers) {
        config.headers.set("Authorization", `Bearer ${token}`);
      }

      return config;
    },
    (error: unknown) => Promise.reject(error)
  );

  /**
   * Response Interceptor — 401 갱신 처리
   */
  instance.interceptors.response.use(
    (response: AxiosResponse) => response,
    async (error: AxiosError<ApiError>) => {
      const originalRequest = error.config as RetriableRequestConfig | undefined;

      // 401 에러가 아니거나 originalRequest가 없거나 이미 갱신 후 재시도된 요청이면 그대로 reject
      if (error.response?.status !== 401 || !originalRequest || originalRequest._retry) {
        return Promise.reject(error);
      }

      // 서버(SSR)에서는 쿠키·브릿지 갱신과 리다이렉트가 불가능하므로 갱신을 시도하지 않는다
      if (typeof window === "undefined") {
        return Promise.reject(error);
      }

      // API 오리진 밖(절대 URL) 요청의 401은 우리 인증 토큰과 무관하므로 갱신·재시도 없이 그대로 전파한다
      if (!isApiOriginRequest(originalRequest.url)) {
        return Promise.reject(error);
      }

      // 이미 토큰 갱신 중인 경우 → 대기열에 추가
      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(
          (token) => {
            // 갱신된 토큰으로 원래 요청 재시도
            originalRequest._retry = true;
            if (originalRequest.headers) {
              originalRequest.headers.set("Authorization", `Bearer ${token}`);
            }
            return instance(originalRequest);
          },
          (refreshError: unknown) => {
            // 호출부의 error.response?.status 분기가 깨지지 않도록 각자의 원래 AxiosError를 reject하고
            // 갱신 실패 원인은 cause로 전달한다
            error.cause = toError(refreshError);
            return Promise.reject(error);
          }
        );
      }

      // 첫 번째 401 → 토큰 갱신 시작
      isRefreshing = true;

      try {
        const newAccessToken = await strategy.refreshAccessToken();

        // 갱신 불가(리프레시 토큰 없음 등)도 갱신 실패와 같은 경로로 처리한다
        if (!newAccessToken) {
          throw new Error("토큰을 갱신할 수 없습니다.");
        }

        // 대기열의 모든 요청을 새 토큰으로 재시도
        processQueue(null, newAccessToken);

        // 원래 요청도 새 토큰으로 재시도
        originalRequest._retry = true;
        if (originalRequest.headers) {
          originalRequest.headers.set("Authorization", `Bearer ${newAccessToken}`);
        }
        return instance(originalRequest);
      } catch (refreshError) {
        // 토큰 갱신 실패 → 모든 대기 요청 에러 처리
        processQueue(refreshError, null);

        // 일시 장애(네트워크·타임아웃·갱신 엔드포인트 5xx)는 리프레시 토큰 무효가 아니다 —
        // 세션(쿠키·스토어)을 지우지 않고 요청만 실패시켜, 백엔드 재배포가 액세스 토큰 만료와
        // 겹칠 때 유효한 리프레시 토큰을 가진 사용자까지 강제 로그아웃되는 것을 막는다.
        // 갱신 엔드포인트가 명시적으로 4xx를 준 경우(실제 토큰 무효)만 로그아웃 처리한다.
        const isTransientRefreshFailure =
          isNetworkError(refreshError) || (isAxiosError(refreshError) && (refreshError.response?.status ?? 0) >= 500);

        if (!isTransientRefreshFailure) {
          strategy.onRefreshFailure();
        }

        // 호출부의 error.response?.status 분기가 깨지지 않도록 원래 AxiosError를 reject하고
        // 갱신 실패 원인은 cause로 전달한다
        error.cause = toError(refreshError);
        return Promise.reject(error);
      } finally {
        isRefreshing = false;
      }
    }
  );
};

/**
 * Axios 인스턴스 생성
 */
export const axiosInstance: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    "Content-Type": "application/json",
  },
});

// 인증 배선 — 웹뷰를 지원하려면 `@/shared/lib/axios-webview`의 getTokenStrategy를 import해
// `setupAuthInterceptor(axiosInstance, getTokenStrategy(webTokenStrategy))`로 바꾼다.
// 웹 전략을 인자로 넘기는 형태라 웹뷰 파일이 이 모듈을 값으로 되참조하지 않는다(런타임 순환 방지).
// 절차는 optional/webview/README.md 5단계.
setupAuthInterceptor(axiosInstance, webTokenStrategy);
