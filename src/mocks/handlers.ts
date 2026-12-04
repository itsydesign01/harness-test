/**
 * MSW 요청 핸들러 (기본 happy-path)
 *
 * 테스트와 개발 목킹이 같은 핸들러를 공유한다. 개별 테스트에서 오류 응답이 필요하면
 * 이 파일을 고치지 말고 `server.use(...)`로 그 테스트에서만 덮어쓴다.
 *
 * 경로는 API_BASE_URL(기본 `/api/v1`)을 접두사로 붙인 상대 경로다. MSW는 상대 경로를
 * 실행 환경의 origin 기준으로 해석하므로 jsdom(테스트)과 브라우저(개발) 양쪽에서 동작한다.
 */
import { http, HttpResponse } from "msw";

import { API_BASE_URL, API_ENDPOINTS } from "@/shared/constants";
import type { ApiResponse } from "@/shared/types/common.type";

import type { User } from "@/entities/user";

/** 엔드포인트 상수를 실제 요청 경로로 바꾼다. */
export const apiPath = (path: string) => `${API_BASE_URL}${path}`;

/** ApiResponse<T> 봉투를 씌운 200 응답을 만든다. */
export const apiSuccess = <T>(data: T, statusCode = 200) =>
  HttpResponse.json<ApiResponse<T>>({ data, statusCode }, { status: statusCode });

/** 목 유저 — 테스트에서 참조할 수 있도록 export한다. */
export const mockUser: User = {
  id: "user-1",
  email: "test@example.com",
  name: "테스트 유저",
  profileImage: null,
  createdAt: "2026-01-01T00:00:00.000Z",
};

export const handlers = [
  // 소셜 로그인 — 네 provider 모두 LoginResponse 계약(auth.api.ts)에 맞는 동일한 목 응답을 준다.
  ...Object.values(API_ENDPOINTS.AUTH.SOCIAL).map((path) =>
    http.post(apiPath(path), () =>
      apiSuccess({ accessToken: "social-access-token", refreshToken: "social-refresh-token", user: mockUser })
    )
  ),

  http.get(apiPath(API_ENDPOINTS.AUTH.ME), () => apiSuccess(mockUser)),

  http.post(apiPath(API_ENDPOINTS.AUTH.REFRESH), () =>
    apiSuccess({ accessToken: "new-access-token", refreshToken: "new-refresh-token" })
  ),

  http.get(apiPath(API_ENDPOINTS.USER.DETAIL(":userId")), ({ params }) =>
    apiSuccess({ ...mockUser, id: String(params.userId), bio: null, phone: null })
  ),
];
