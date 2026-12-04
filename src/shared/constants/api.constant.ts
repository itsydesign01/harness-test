/**
 * API 엔드포인트 상수 정의
 *
 * - 환경별 기본 URL을 통일된 형태로 가공합니다.
 * - 화면/도메인에서 필요한 REST 경로를 한 곳에 모아 재사용성을 높입니다.
 */

import { env } from "@/shared/config/env";

/**
 * API 기본 URL.
 *
 * 값의 검증·기본값 대체는 [env.ts](../config/env.ts)가 담당한다(미설정은 `/api/v1`로 대체,
 * 형식이 틀리면 프로덕션에서 차단). 여기서는 형태만 정규화한다.
 * - 절대 URL(`https://...`)이면 그대로 사용
 * - 절대 경로(`/api/v1`)면 그대로 사용
 * - 상대 경로(`api/v1`)면 절대 경로로 변환
 */
const rawApiBaseUrl = env.NEXT_PUBLIC_API_BASE_URL;

export const API_BASE_URL = rawApiBaseUrl.startsWith("http")
  ? rawApiBaseUrl
  : rawApiBaseUrl.startsWith("/")
    ? rawApiBaseUrl
    : `/${rawApiBaseUrl}`;

/**
 * 서비스 전반에서 사용하는 REST 엔드포인트 모음입니다.
 * - UI 코드에서는 하드코딩 대신 `API_ENDPOINTS`를 이용해 URL을 구성합니다.
 * - 경로 변경 시 한 곳에서 수정할 수 있습니다.
 */
export const API_ENDPOINTS = {
  // 예시
  AUTH: {
    SOCIAL: {
      KAKAO: "/auth/kakao",
      APPLE: "/auth/apple",
      NAVER: "/auth/naver",
      GOOGLE: "/auth/google",
    },
    ME: "/auth/me",
    REFRESH: "/auth/refresh",
  },
  USER: {
    /**
     * 유저 상세 (동적 경로)
     *
     * axios는 경로를 인코딩하지 않는다. 호출부가 `encodeURIComponent`를 거친 값을 넘겨야
     * `me/settings` 같은 값이 다른 엔드포인트를 호출하는 것을 막는다.
     * MSW 핸들러는 `DETAIL(":userId")`로 같은 정본에서 패턴을 파생시킨다.
     */
    DETAIL: (userId: string) => `/users/${userId}` as const,

    // ─── 아래는 프로젝트에 맞게 확장하세요 ───

    // TERMS: "/users/me/terms",
    // SETTINGS: "/users/me/settings",
    // CHAT_HISTORY_SETTING: "/users/me/settings/chat-history",
    // WITHDRAWAL: "/users/me",
  },
} as const;
