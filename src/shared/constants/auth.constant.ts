/**
 * 인증 흐름 계약 상수 (Auth Contract Constants)
 *
 * 쿠키 이름과 리다이렉트 쿼리 파라미터는 **여러 레이어가 같은 값을 읽어야만 동작한다.**
 * 한 곳만 어긋나도 타입 검사·lint는 통과하고 런타임에서 조용히 깨지므로 정본을 여기 한 곳에 둔다.
 *
 * ## 이 값을 읽는 곳
 * | 지점 | 용도 |
 * | --- | --- |
 * | [proxy.ts](../../proxy.ts) | 요청 진입 시 액세스 토큰 유무로 인증 게이트 판정 |
 * | [axios.ts](../lib/axios.ts) | 요청에 Bearer 첨부 · 401 갱신 · 실패 시 로그인 이동 |
 * | [server-fetch.ts](../lib/server-fetch.ts) | Server Component에서 `await cookies()`로 토큰 첨부 |
 * | [cookie.util.ts](../utils/cookie.util.ts) | 저장·삭제 |
 * | [cookie-server.util.ts](../utils/cookie-server.util.ts) | 서버에서 유저 정보 읽기 |
 * | `features/auth` | 로그인 성공 시 토큰 저장 |
 *
 * ⚠️ 쿠키 저장소를 바꾸면(localStorage 등) 프록시는 쿠키를 보고 인증됐다고 판단하는데 요청에는
 *    토큰이 실리지 않아 `/login` ↔ `/` 리다이렉트 루프가 발생한다. 저장소를 바꿀 때는 위 표의
 *    지점을 모두 함께 옮겨야 한다.
 *
 * @example
 * import { AUTH_COOKIE_KEYS } from "@/shared/constants";
 *
 * setCookie(AUTH_COOKIE_KEYS.ACCESS_TOKEN, accessToken);
 */

/**
 * 인증 쿠키 이름.
 *
 * 백엔드가 내려주는 실제 쿠키 이름에 맞춰 **이 값만** 바꾸면 모든 소비 지점이 함께 따라온다.
 *
 * `USER_INFO`는 httpOnly가 아니라 사용자가 값을 바꿔 넣을 수 있다. 표시용 캐시로만 쓰고
 * 인가 판단은 서버가 토큰을 검증한 응답을 근거로 한다.
 */
export const AUTH_COOKIE_KEYS = {
  /** 액세스 토큰 — Authorization 헤더와 프록시 인증 게이트가 함께 읽는다 */
  ACCESS_TOKEN: "webAccessToken",
  /** 리프레시 토큰 — 401 갱신에만 쓴다 */
  REFRESH_TOKEN: "webRefreshToken",
  /** 유저 표시 정보 (JSON 직렬화) — 조작 가능하므로 스키마 검증 후 사용 */
  USER_INFO: "webUserInfo",
} as const;

/**
 * 로그인 후 복귀할 경로를 실어 나르는 쿼리 파라미터 이름.
 *
 * 생산자(프록시·axios 인터셉터)와 소비자(로그인 폼)가 같은 이름을 써야 한다.
 * 어긋나면 에러 없이 복귀가 홈으로 떨어져 원인을 추적하기 어렵다.
 */
export const AUTH_REDIRECT_PARAM = "redirect";
