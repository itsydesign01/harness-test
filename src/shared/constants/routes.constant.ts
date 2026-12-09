/**
 * 라우트 경로 상수 (Route Constants)
 *
 * 애플리케이션의 모든 라우트 경로를 한 곳에서 관리합니다.
 *
 * ## 사용 이유
 * - 하드코딩된 경로 문자열 방지
 * - 경로 변경 시 한 곳에서만 수정하면 됨
 * - IDE 자동완성으로 경로 실수 방지
 * - 타입 안전성 보장 (as const)
 *
 * ## 규칙
 * - 정적 라우트: 문자열 상수로 정의
 * - 동적 라우트: 함수로 정의 (파라미터를 받아 경로 반환)
 * - 인증 없이 접근할 경로를 추가하면 proxy.ts의 PUBLIC_PATHS 배열에도 넣어야 한다
 *   (여기 정의만으로는 공개되지 않는다 — 누락하면 보호 경로로 취급되어 로그인으로 리다이렉트된다)
 *
 * @example
 * import { ROUTES } from "@/shared/constants";
 *
 * // Link 컴포넌트에서
 * <Link href={ROUTES.AUTH.LOGIN}>로그인</Link>
 *
 * // router.push에서
 * router.push(ROUTES.MAIN.HOME);
 */
export const ROUTES = {
  /** 인증 관련 경로 */
  AUTH: {
    /** 로그인 페이지 */
    LOGIN: "/login",
    /** 회원가입 페이지 (proxy.ts PUBLIC_PATHS·signupSchema와 명칭 통일) */
    SIGNUP: "/signup",
    /**
     * 소셜 로그인 콜백 진입점 (하위 경로 포함 — `/auth/kakao` 등).
     *
     * 인증 상태여도 홈으로 튕기면 안 된다. 쿼리로 실려 온 `code`·`state`가 사라져
     * 콜백 처리가 실패한다. proxy.ts가 이 경로를 CALLBACK_PATHS로 따로 취급한다.
     */
    CALLBACK: "/auth",
  },

  /** 메인 페이지 경로 */
  MAIN: {
    /** 홈 */
    HOME: "/",
  },

  /** 직원 관리 경로 */
  EMPLOYEES: {
    /** 본사 직원 목록 (CF00101) */
    HEADQUARTERS: "/employees/headquarters",
    /** 협력사 직원 목록 (CF00201) */
    PARTNERS: "/employees/partners",
    /** 직원 상세 (CF00301, 동적 라우트) */
    DETAIL: (employeeId: string) => `/employees/${employeeId}` as const,
  },

  // ─── 아래는 프로젝트에 맞게 확장하세요 ───

  // /** 프로필 — MAIN 안에 추가 (src/app에 대응하는 page.tsx를 만든 뒤 해제) */
  // PROFILE: "/profile",

  // /** 커뮤니티 경로 */
  // COMMUNITY: {
  //   /** 게시글 목록 */
  //   LIST: "/community",
  //   /** 게시글 상세 (동적 라우트) */
  //   DETAIL: (id: string) => `/community/${id}` as const,
  //   /** 게시글 작성 */
  //   CREATE: "/community/create",
  //   /** 게시글 수정 (동적 라우트) */
  //   EDIT: (id: string) => `/community/${id}/edit` as const,
  // },
} as const;
