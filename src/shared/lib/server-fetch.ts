/**
 * 서버 사이드 데이터 페칭 (Server Component · Route Handler 전용)
 *
 * [axios.ts](./axios.ts)의 axiosInstance는 **브라우저 전용**이다.
 * - baseURL이 상대 경로(`/api/v1`)일 수 있어 서버에서 호출하면 `ERR_INVALID_URL`로 실패한다.
 * - 토큰을 `document.cookie`에서만 읽으므로 서버에서는 Authorization 헤더가 비어 401이 된다.
 *
 * 이 모듈이 그 반대편을 담당한다. 절대 URL을 만들고, `await cookies()`로 토큰을 읽어 붙인다.
 *
 * ## axios 인터셉터와의 차이 — 401 자동 갱신이 없다
 * 서버에는 쿠키를 다시 굽거나 로그인으로 하드 내비게이션할 방법이 없다. 401은 그대로 던진다.
 * [proxy.ts](../../proxy.ts)는 요청 진입 시점에 쿠키 **부재**만 막는다 — 만료된 토큰은 게이트를
 * 통과해 여기서 401로 표면화되므로, 호출부가 `ServerFetchError.statusCode === 401`을 잡아
 * `redirect(ROUTES.AUTH.LOGIN)`으로 처리한다.
 *
 * ⚠️ `@/shared/lib` 배럴에 re-export하지 않는다. 배럴은 QueryProvider 등 클라이언트 코드가
 *    import하므로 `server-only`가 섞이는 순간 클라이언트 빌드가 깨진다. 직접 경로로 import한다.
 *
 * @example
 * // app/page.tsx (Server Component)
 * import { serverFetch } from "@/shared/lib/server-fetch";
 * import type { User } from "@/entities/user";
 *
 * export default async function HomePage() {
 *   const user = await serverFetch<User>("/auth/me");
 *   return <Home user={user} />;
 * }
 */
import { getServerApiBaseUrl } from "@/shared/config/server-env";
import { AUTH_COOKIE_KEYS } from "@/shared/constants/auth.constant";
import type { ApiError, ApiResponse } from "@/shared/types/common.type";
import { getCookieServer } from "@/shared/utils/cookie-server.util";

// `server-only`는 패키지 해석 단계에서 클라이언트 번들을 막는 가드라 import 위치와 무관하다.
// (simple-import-sort의 그룹 설정상 부작용 import가 마지막으로 정렬된다)
import "server-only";

/** 서버 fetch 실패 — 호출부가 상태 코드로 분기할 수 있도록 응답 정보를 함께 싣는다. */
export class ServerFetchError extends Error {
  readonly statusCode: number;
  readonly body: ApiError | null;

  constructor(message: string, statusCode: number, body: ApiError | null) {
    super(message);
    this.name = "ServerFetchError";
    this.statusCode = statusCode;
    this.body = body;
  }
}

export interface ServerFetchOptions extends Omit<RequestInit, "body"> {
  /** JSON 직렬화할 요청 본문 — 문자열로 미리 만들 필요 없다. */
  body?: unknown;
  /** 인증 쿠키를 Authorization 헤더로 첨부할지 (기본 true). 공개 API에는 false. */
  withAuth?: boolean;
}

/** 본문이 JSON이 아니거나 비어 있을 수 있으므로 파싱 실패를 null로 흡수한다. */
const parseJsonSafely = async (response: Response): Promise<unknown> => {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

/**
 * 서버에서 API를 호출하고 `ApiResponse<T>` 봉투를 벗겨 `data`만 돌려준다.
 *
 * 2xx인데 본문이 비어 있으면(204 No Content, 빈 200 — 로그아웃 등 상태변경류 엔드포인트)
 * `undefined`를 반환한다. 이런 엔드포인트를 호출할 때는 `T`를 `void`(또는 `undefined` 유니온)로 잡는다.
 *
 * @throws {ServerFetchError} 응답이 2xx가 아닐 때
 */
export const serverFetch = async <T>(path: string, options: ServerFetchOptions = {}): Promise<T> => {
  const { body, withAuth = true, headers, ...init } = options;

  const requestHeaders = new Headers(headers);
  if (body !== undefined && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  if (withAuth) {
    const token = await getCookieServer(AUTH_COOKIE_KEYS.ACCESS_TOKEN);
    if (token) requestHeaders.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${getServerApiBaseUrl()}${path}`, {
    ...init,
    headers: requestHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const payload = await parseJsonSafely(response);

  if (!response.ok) {
    const errorBody = payload as ApiError | null;
    throw new ServerFetchError(
      errorBody?.message ?? `요청이 실패했습니다. (${response.status})`,
      response.status,
      errorBody
    );
  }

  // 2xx + 빈 본문(204 등)이면 payload가 null이다 — 봉투 접근 시 null 역참조가 되므로 먼저 반환한다.
  if (payload === null) {
    return undefined as T;
  }

  return (payload as ApiResponse<T>).data;
};
