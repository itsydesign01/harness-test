/**
 * 클라이언트 쿠키 유틸 (`document.cookie` 기반)
 *
 * 여기서 만드는 쿠키는 JS로 읽고 쓰는 이상 **HttpOnly일 수 없다**. 인증 토큰(액세스·리프레시)을
 * 이 저장소에 두는 것은 axios가 브라우저에서 직접 토큰을 읽어 Authorization 헤더로 붙이는
 * 아키텍처([axios.ts](../lib/axios.ts)의 `webTokenStrategy`)가 요구하는 **의도적 트레이드오프**다 —
 * XSS가 발생하면 `document.cookie`로 토큰이 탈취될 수 있음을 감수한다.
 * 완화책으로 토큰 쿠키에는 기본 365일 대신 `AUTH_COOKIE_TTL_DAYS`의 명시적 TTL을 넘겨
 * 브라우저에 남는 노출 기간을 줄인다.
 */
import { z } from "zod";

import { AUTH_COOKIE_KEYS } from "@/shared/constants/auth.constant";

/**
 * 인증 토큰 쿠키 TTL(일) — 정본
 *
 * `setCookie` 기본값(365일)을 토큰에 그대로 쓰면 리프레시 토큰이 1년간 브라우저에 남는다.
 * 토큰 쿠키를 굽는 모든 지점(axios 갱신 경로·로그인 뮤테이션)은 이 값을 `days`로 넘긴다.
 * 백엔드 토큰 만료 정책이 바뀌면 여기서만 고친다.
 */
export const AUTH_COOKIE_TTL_DAYS = {
  ACCESS_TOKEN: 1,
  REFRESH_TOKEN: 30,
} as const;

/**
 * 쿠키 설정
 *
 * 값은 encodeURIComponent로 인코딩되어 저장된다. (`;`·`=` 등이 섞인 값이
 * 쿠키 속성으로 해석되는 것을 막기 위함 — getCookie가 대칭으로 디코딩한다.)
 *
 * @param name 쿠키 이름
 * @param value 쿠키 값
 * @param days 만료일 (기본값: 365일, null이면 세션 쿠키)
 */
export const setCookie = (name: string, value: string, days: number | null = 365): void => {
  if (typeof document === "undefined") return;

  let cookieString = `${name}=${encodeURIComponent(value)}; path=/; SameSite=Lax`;

  // 현재 프로토콜이 HTTPS인지 확인
  const isSecure = typeof window !== "undefined" && window.location.protocol === "https:";

  if (isSecure) {
    cookieString += "; Secure";
  }

  if (days !== null) {
    const expires = new Date();
    expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
    cookieString += `; expires=${expires.toUTCString()}`;
  }
  // days가 null이면 세션 쿠키 (만료 시간 없음)

  document.cookie = cookieString;
};

/**
 * 쿠키 읽기
 *
 * 같은 이름의 쿠키가 여러 개(도메인·경로 조합)면 document.cookie 순서상 첫 값을 반환한다.
 */
export const getCookie = (name: string): string | null => {
  if (typeof document === "undefined") return null;

  for (const pair of document.cookie.split(";")) {
    const separatorIndex = pair.indexOf("=");
    if (separatorIndex === -1) continue;
    if (pair.slice(0, separatorIndex).trim() !== name) continue;

    const rawValue = pair.slice(separatorIndex + 1).trim();
    if (!rawValue) return null;

    try {
      return decodeURIComponent(rawValue);
    } catch {
      // 인코딩 규약 이전에 저장된 값 호환
      return rawValue;
    }
  }

  return null;
};

/**
 * 쿠키 삭제
 */
export const deleteCookie = (name: string): void => {
  if (typeof document === "undefined") return;

  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
};

/**
 * 모든 인증 관련 쿠키 삭제
 */
export const deleteAllAuthCookies = (): void => {
  deleteCookie(AUTH_COOKIE_KEYS.ACCESS_TOKEN);
  deleteCookie(AUTH_COOKIE_KEYS.REFRESH_TOKEN);
  deleteCookie(AUTH_COOKIE_KEYS.USER_INFO);
};

/**
 * 유저 정보 쿠키 스키마 (쿠키에 저장할 정보)
 *
 * 이 쿠키는 httpOnly가 아니라 사용자가 직접 조작할 수 있다.
 * 읽는 쪽에서 반드시 이 스키마로 검증해 형태가 깨진 값이 타입만 통과하는 것을 막는다.
 * userId는 userInfo에 포함되어 별도 쿠키로 저장하지 않음
 */
export const userInfoCookieSchema = z.object({
  /** userId (API 응답의 id 필드) */
  id: z.string(),
  email: z.string(),
  name: z.string(),
  profileImageUrl: z.string(),
  provider: z.string(),
  phoneNumber: z.string().nullable(),
  isTermsAgreed: z.boolean(),
  isPrivacyAgreed: z.boolean(),
  isMarketingAgreed: z.boolean(),
});

export type UserInfoCookie = z.infer<typeof userInfoCookieSchema>;

/**
 * 유저 정보를 쿠키에 저장
 */
export const setUserInfoCookie = (userInfo: UserInfoCookie, days: number | null = 365): void => {
  setCookie(AUTH_COOKIE_KEYS.USER_INFO, JSON.stringify(userInfo), days);
};

/**
 * 쿠키에서 유저 정보 조회
 *
 * 표시용 캐시일 뿐 인가(권한) 판단 근거로 쓰지 않는다.
 */
export const getUserInfoCookie = (): UserInfoCookie | null => {
  const cookieValue = getCookie(AUTH_COOKIE_KEYS.USER_INFO);
  if (!cookieValue) return null;

  try {
    const parsed = userInfoCookieSchema.safeParse(JSON.parse(cookieValue));
    if (!parsed.success) {
      console.error("유저 정보 쿠키 형식이 올바르지 않습니다.");
      return null;
    }
    return parsed.data;
  } catch (error) {
    console.error("유저 정보 쿠키 파싱 실패:", error);
    return null;
  }
};
