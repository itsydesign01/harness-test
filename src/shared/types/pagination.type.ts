/**
 * 페이지네이션 관련 공통 타입
 *
 * 서버 API의 페이지네이션 응답 형식을 정의합니다.
 * 오프셋 기반과 커서 기반 모두 지원합니다.
 *
 * ## 오프셋 기반 vs 커서 기반
 * - 오프셋: 전통적인 페이지 번호 방식 (1, 2, 3, ...)
 *   → 게시판, 관리자 목록 등 페이지 이동이 필요한 경우
 *
 * - 커서: 마지막 항목의 ID를 기준으로 다음 데이터 요청
 *   → 무한 스크롤, 피드, 타임라인 등 연속 로딩이 필요한 경우
 */

// ─── 오프셋 기반 페이지네이션 ───

/**
 * 오프셋 기반 페이지네이션 요청 파라미터
 *
 * @example
 * const params: PaginationParams = {
 *   page: 1,
 *   size: 20,
 *   sort: "createdAt",
 *   order: "desc",
 * };
 */
export interface PaginationParams {
  /** 페이지 번호 (1부터 시작) */
  page: number;
  /** 페이지당 항목 수 */
  size: number;
  /** 정렬 기준 필드 (선택) */
  sort?: string;
  /** 정렬 방향 (선택) */
  order?: "asc" | "desc";
}

/**
 * 오프셋 기반 페이지네이션 응답 메타 정보
 *
 * 서버에서 반환하는 페이지네이션 메타 데이터입니다.
 * 페이지 네비게이션 UI 렌더링에 사용합니다.
 */
export interface PaginationMeta {
  /** 현재 페이지 번호 */
  currentPage: number;
  /** 페이지당 항목 수 */
  pageSize: number;
  /** 전체 항목 수 */
  totalCount: number;
  /** 전체 페이지 수 */
  totalPages: number;
  /** 다음 페이지 존재 여부 */
  hasNext: boolean;
  /** 이전 페이지 존재 여부 */
  hasPrevious: boolean;
}

/**
 * 오프셋 기반 페이지네이션 응답 래퍼
 *
 * @example
 * // API 응답 타입으로 사용
 * type GetPostsResponse = PaginatedResponse<Post>;
 *
 * // 사용
 * const { data } = await axios.get<ApiResponse<PaginatedResponse<Post>>>("/posts");
 * const { items, meta } = data.data;
 * console.log(items); // Post[]
 * console.log(meta.totalCount); // 전체 게시글 수
 */
export interface PaginatedResponse<T> {
  /** 데이터 목록 */
  items: T[];
  /** 페이지네이션 메타 정보 */
  meta: PaginationMeta;
}

// ─── 커서 기반 페이지네이션 ───

/**
 * 커서 기반 페이지네이션 요청 파라미터
 *
 * @example
 * const params: CursorPaginationParams = {
 *   cursor: "last-item-id",
 *   limit: 20,
 * };
 */
export interface CursorPaginationParams {
  /** 커서 값 (마지막 항목의 ID 등). 첫 요청 시 undefined */
  cursor?: string;
  /** 가져올 항목 수 */
  limit: number;
}

/**
 * 커서 기반 페이지네이션 응답 메타 정보
 */
export interface CursorPaginationMeta {
  /** 다음 커서 값 (마지막 페이지면 null) */
  nextCursor: string | null;
  /** 다음 페이지 존재 여부 */
  hasNext: boolean;
}

/**
 * 커서 기반 페이지네이션 응답 래퍼
 *
 * TanStack Query의 useInfiniteQuery와 함께 사용합니다.
 *
 * @example
 * // API 응답 타입으로 사용
 * type GetFeedResponse = CursorPaginatedResponse<FeedItem>;
 *
 * // useInfiniteQuery와 사용
 * const { data } = useInfiniteQuery({
 *   queryKey: ["feed"],
 *   queryFn: ({ pageParam }) => getFeed({ cursor: pageParam, limit: 20 }),
 *   getNextPageParam: (lastPage) => lastPage.meta.nextCursor,
 * });
 */
export interface CursorPaginatedResponse<T> {
  /** 데이터 목록 */
  items: T[];
  /** 페이지네이션 메타 정보 */
  meta: CursorPaginationMeta;
}
