/**
 * TanStack Query 키 상수 (Query Keys)
 *
 * 모든 Query Key를 한 곳에서 관리하여 일관성을 유지합니다.
 *
 * ## 사용 이유
 * - 캐시 무효화 시 동일한 키를 참조할 수 있습니다.
 * - 오타로 인한 캐시 키 불일치를 방지합니다.
 * - IDE 자동완성으로 키를 쉽게 찾을 수 있습니다.
 *
 * ## 네이밍 규칙
 * - 1단계: 도메인 이름 (복수형, 예: USERS, POSTS)
 * - 2단계: 세부 구분 (all, detail, list, infinite 등)
 * - 3단계: 파라미터 (id, filter 등)
 *
 * ## 패턴 설명
 * - `all`: 해당 도메인의 모든 쿼리 (invalidateQueries 시 일괄 무효화)
 * - `list(filter)`: 필터 조건이 있는 목록 쿼리
 * - `detail(id)`: 특정 항목 상세 쿼리
 * - `infinite(filter)`: 무한 스크롤 쿼리
 *
 * @example
 * // Query에서 사용
 * useQuery({
 *   queryKey: QUERY_KEYS.USERS.detail("user-1"),
 *   queryFn: () => getUserDetail("user-1"),
 * });
 *
 * @example
 * // 캐시 무효화에서 사용
 * // USERS 도메인의 모든 쿼리 캐시를 무효화
 * queryClient.invalidateQueries({
 *   queryKey: QUERY_KEYS.USERS.all,
 * });
 *
 * @example
 * // 특정 사용자의 캐시만 무효화
 * queryClient.invalidateQueries({
 *   queryKey: QUERY_KEYS.USERS.detail("user-1"),
 * });
 */
export const QUERY_KEYS = {
  /** 인증 관련 쿼리 키 */
  AUTH: {
    /** 인증 도메인 전체 */
    all: ["auth"] as const,
    /** 현재 로그인한 사용자 정보 */
    me: () => [...QUERY_KEYS.AUTH.all, "me"] as const,
  },

  /** 사용자 관련 쿼리 키 */
  USERS: {
    /** 사용자 도메인 전체 */
    all: ["users"] as const,
    /** 특정 사용자 상세 */
    detail: (userId: string) => [...QUERY_KEYS.USERS.all, "detail", userId] as const,

    // ─── 아래는 프로젝트에 맞게 확장하세요 (API_ENDPOINTS.USER.SETTINGS와 함께 해제) ───

    // /** 사용자 설정 */
    // settings: () => [...QUERY_KEYS.USERS.all, "settings"] as const,
  },

  // ─── 아래는 프로젝트에 맞게 확장하세요 ───

  // /** 게시글 관련 쿼리 키 */
  // POSTS: {
  //   all: ["posts"] as const,
  //   list: (filter?: Record<string, unknown>) =>
  //     [...QUERY_KEYS.POSTS.all, "list", filter] as const,
  //   detail: (postId: string) =>
  //     [...QUERY_KEYS.POSTS.all, "detail", postId] as const,
  //   infinite: (filter?: Record<string, unknown>) =>
  //     [...QUERY_KEYS.POSTS.all, "infinite", filter] as const,
  // },
} as const;
