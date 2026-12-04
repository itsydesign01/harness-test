import { type NextRequest, NextResponse } from "next/server";

import { AUTH_COOKIE_KEYS, AUTH_REDIRECT_PARAM } from "@/shared/constants/auth.constant";
import { ROUTES } from "@/shared/constants/routes.constant";

/** 세그먼트 경계까지 비교한다 — "/auth"가 "/authors"를 삼키지 않도록. */
const matchesPath = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

/**
 * 인증 프록시 (Next.js 16)
 *
 * Next 16부터 `middleware` 컨벤션은 `proxy`로 이름이 바뀌었다.
 * (파일명 `proxy.ts`, named export `proxy`, 런타임은 `nodejs` 고정 — edge 미지원)
 *
 * 쿠키 기반 인증 상태를 확인하여 보호된 경로에 대한 접근을 제어합니다.
 * - 미인증 사용자 → 로그인 페이지로 리다이렉트 (redirect 쿼리 파라미터 포함)
 * - 인증된 사용자가 공개 경로 접근 → 홈으로 리다이렉트
 *
 * 경로와 쿠키 이름은 이 파일에 하드코딩하지 않는다. 라우트는 `ROUTES`([routes.constant.ts](./shared/constants/routes.constant.ts)),
 * 쿠키 이름은 `AUTH_COOKIE_KEYS`([auth.constant.ts](./shared/constants/auth.constant.ts))가 정본이다 —
 * 프록시·axios·features/auth가 같은 값을 읽어야 하므로 한 곳에서만 바꾼다.
 *
 * @example
 * // 인증 없이 접근 가능한 경로를 늘리려면 ROUTES에 정의한 뒤 아래 PUBLIC_PATHS에 추가한다.
 * const PUBLIC_PATHS = [ROUTES.AUTH.LOGIN, ROUTES.AUTH.SIGNUP, ROUTES.AUTH.CALLBACK];
 */

/** 인증이 필요하지 않은 공개 경로 */
const PUBLIC_PATHS = [ROUTES.AUTH.LOGIN, ROUTES.AUTH.SIGNUP, ROUTES.AUTH.CALLBACK];

/** 인증 결과를 쿼리로 받아 처리하는 콜백 경로 — 인증 상태여도 홈으로 튕기면 code·state가 사라진다. */
const CALLBACK_PATHS = [ROUTES.AUTH.CALLBACK];
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const isPublicPath = PUBLIC_PATHS.some((path) => matchesPath(pathname, path));
  const isCallbackPath = CALLBACK_PATHS.some((path) => matchesPath(pathname, path));

  // 쿠키에서 인증 토큰 확인
  const accessToken = request.cookies.get(AUTH_COOKIE_KEYS.ACCESS_TOKEN)?.value;

  // 미인증 사용자가 보호된 경로 접근 시 로그인으로 리다이렉트
  // (nextUrl.clone() + pathname 교체 — new URL()과 달리 basePath가 보존된다)
  if (!accessToken && !isPublicPath) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = ROUTES.AUTH.LOGIN;
    loginUrl.search = "";
    // 로그인 후 원래 화면(쿼리 포함)으로 복귀시킨다.
    loginUrl.searchParams.set(AUTH_REDIRECT_PARAM, `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  // 인증된 사용자가 로그인 페이지 접근 시 홈으로 리다이렉트
  if (accessToken && isPublicPath && !isCallbackPath) {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = ROUTES.MAIN.HOME;
    homeUrl.search = "";
    return NextResponse.redirect(homeUrl);
  }

  return NextResponse.next();
}

export const config = {
  // 인증 검사에서 제외:
  // - /api (리다이렉트 대신 JSON을 받아야 함)
  // - /_next (프레임워크 자산)
  // - /.well-known (App Links·Universal Links 등 쿠키 없는 크롤러가 읽는다)
  // - 알려진 정적 자산 확장자로 끝나는 경로 (이미지·스크립트·폰트·SEO 파일·sw.js 등 — HTML 리다이렉트를 받으면 안 된다)
  //   ⚠️ "점이 있는 모든 경로"(`.*\.[^/]*$`)로 일반화하지 말 것 — 동적 세그먼트에 점이 든 값
  //   (`/reports/q1.v2`, 이메일 세그먼트 등)까지 proxy가 호출되지 않아 인증 게이트가 통째로 우회된다.
  //   새 자산 타입이 307 리다이렉트를 받으면 아래 확장자 목록에 추가한다.
  matcher: [
    "/((?!api(?:/|$)|_next/|\\.well-known/|.*\\.(?:svg|png|jpe?g|gif|webp|avif|ico|css|js|mjs|map|woff2?|ttf|otf|txt|xml|json|webmanifest|pdf)$).*)",
  ],
};
