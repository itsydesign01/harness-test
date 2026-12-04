/**
 * 서버 컴포넌트 전용 쿠키 유틸리티
 *
 * Next.js App Router의 `cookies()` 함수를 사용하므로 **서버 컴포넌트에서만** 사용 가능합니다.
 * barrel export(`@/shared/utils`)에 포함되어 있지 않으므로 직접 경로를 지정하여 import해야 합니다.
 *
 * ⚠️ Next.js 15+ 부터 `cookies()`는 **비동기(Promise)** 입니다. 아래 함수도 모두 async이므로
 *    호출부에서 `await` 해야 합니다.
 *
 * ⚠️ 유저 정보 쿠키(`AUTH_COOKIE_KEYS.USER_INFO`)는 httpOnly가 아니라 사용자가 값을 바꿔 넣을 수 있습니다.
 *    **표시용 캐시로만** 쓰고, 인증·권한 판단은 서버가 토큰을 검증하는 API 응답을 근거로 하세요.
 *
 * @example
 * // 서버 컴포넌트에서 직접 import
 * import { getCookieServer, getUserInfoCookieServer } from "@/shared/utils/cookie-server.util";
 *
 * // page.tsx (서버 컴포넌트) — 헤더에 이름을 미리 그려 깜빡임을 줄이는 용도
 * export default async function Page() {
 *   const userInfo = await getUserInfoCookieServer();
 *
 *   return <Header userName={userInfo?.name} />;
 * }
 *
 * @example
 * // 범용 쿠키 읽기
 * const theme = await getCookieServer("theme"); // "dark" | "light" | null
 */

import { cookies } from "next/headers";

import { AUTH_COOKIE_KEYS } from "@/shared/constants/auth.constant";
import { type UserInfoCookie, userInfoCookieSchema } from "@/shared/utils/cookie.util";

/**
 * 서버 사이드에서 쿠키 읽기
 * Next.js 15+ App Router의 비동기 cookies() 함수 사용
 */
export const getCookieServer = async (name: string): Promise<string | null> => {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(name);
  return cookie?.value || null;
};

/**
 * 서버 사이드에서 유저 정보 쿠키 읽기
 *
 * 조작 가능한 값이므로 스키마로 검증한다. 형태가 다르면 null을 반환한다.
 * Next.js cookies()가 URL 디코딩까지 처리하므로 여기서 별도 디코딩은 하지 않는다.
 */
export const getUserInfoCookieServer = async (): Promise<UserInfoCookie | null> => {
  const cookieValue = await getCookieServer(AUTH_COOKIE_KEYS.USER_INFO);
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
