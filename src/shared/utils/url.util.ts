/**
 * URL 및 쿼리 스트링 유틸리티
 *
 * URL 파라미터 조작, 쿼리 스트링 빌드/파싱을 처리합니다.
 * Next.js App Router의 useSearchParams와 함께 사용합니다.
 */

// ─── 타입 정의 ───

/** 쿼리 파라미터 값 타입 */
type QueryParamValue = string | number | boolean | null | undefined;

/** 쿼리 파라미터 객체 타입 */
type QueryParams = Record<string, QueryParamValue | QueryParamValue[]>;

// ─── 쿼리 스트링 빌드 ───

/**
 * 객체를 URL 쿼리 스트링으로 변환합니다.
 *
 * - null, undefined, 빈 문자열("")은 자동으로 제거됩니다.
 * - 배열 값은 같은 키로 여러 번 추가됩니다 (tags=a&tags=b)
 * - 값은 자동으로 URI 인코딩됩니다.
 *
 * @param params - 쿼리 파라미터 객체
 * @returns 쿼리 스트링 (? 접두사 없음). 파라미터가 없으면 빈 문자열
 *
 * @example
 * buildQueryString({ page: 1, search: "검색어", status: null })
 * // "page=1&search=%EA%B2%80%EC%83%89%EC%96%B4"
 *
 * buildQueryString({ tags: ["react", "next"] })
 * // "tags=react&tags=next"
 *
 * buildQueryString({ active: true, count: 0 })
 * // "active=true&count=0"
 *
 * buildQueryString({}) // ""
 */
export const buildQueryString = (params: QueryParams): string => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    // 배열인 경우 각 요소를 개별 추가
    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item !== null && item !== undefined && item !== "") {
          searchParams.append(key, String(item));
        }
      });
      return;
    }

    // null, undefined, 빈 문자열은 스킵
    if (value === null || value === undefined || value === "") {
      return;
    }

    searchParams.append(key, String(value));
  });

  return searchParams.toString();
};

// ─── 쿼리 스트링 파싱 ───

/**
 * 쿼리 스트링을 객체로 파싱합니다.
 *
 * - ? 접두사 포함/미포함 모두 허용합니다.
 * - 같은 키가 여러 번 나오면 배열로 변환됩니다.
 * - 값은 자동으로 URI 디코딩됩니다.
 *
 * @param queryString - 쿼리 스트링 (? 접두사 포함/미포함 모두 허용)
 * @returns 파싱된 객체
 *
 * @example
 * parseQueryString("?page=1&search=hello")
 * // { page: "1", search: "hello" }
 *
 * parseQueryString("tags=react&tags=next")
 * // { tags: ["react", "next"] }
 *
 * parseQueryString("") // {}
 */
export const parseQueryString = (queryString: string): Record<string, string | string[]> => {
  // ? 접두사 제거
  const cleaned = queryString.startsWith("?") ? queryString.slice(1) : queryString;

  if (!cleaned) return {};

  const params = new URLSearchParams(cleaned);
  const result: Record<string, string | string[]> = {};

  params.forEach((value, key) => {
    const existing = result[key];

    if (existing === undefined) {
      // 첫 번째 값
      result[key] = value;
    } else if (Array.isArray(existing)) {
      // 이미 배열이면 추가
      existing.push(value);
    } else {
      // 두 번째 값 → 배열로 변환
      result[key] = [existing, value];
    }
  });

  return result;
};

// ─── URL 파라미터 업데이트 ───

/**
 * 현재 URL에 쿼리 파라미터를 추가/수정하여 새 URL을 생성합니다.
 *
 * 기존 파라미터는 유지하면서 새 파라미터를 병합합니다.
 * null 또는 undefined를 전달하면 해당 파라미터를 제거합니다.
 *
 * 해시(#fragment)는 파라미터로 섞이지 않고 결과 URL 끝에 그대로 보존됩니다.
 *
 * @param baseUrl - 기본 URL 또는 pathname (쿼리 스트링·해시 포함 가능)
 * @param newParams - 추가/수정할 파라미터
 * @returns 새 URL 문자열
 *
 * @example
 * updateUrlParams("/products?page=1", { page: 2, sort: "latest" })
 * // "/products?page=2&sort=latest"
 *
 * updateUrlParams("/products?page=1&sort=latest", { sort: null })
 * // "/products?page=1"
 *
 * updateUrlParams("/products", { category: "shoes", page: 1 })
 * // "/products?category=shoes&page=1"
 *
 * updateUrlParams("/products?page=1#reviews", { page: 2 })
 * // "/products?page=2#reviews"
 */
export const updateUrlParams = (baseUrl: string, newParams: QueryParams): string => {
  // 해시를 먼저 분리해 쿼리 파싱에 섞이지 않게 함
  const hashIndex = baseUrl.indexOf("#");
  const hash = hashIndex === -1 ? "" : baseUrl.slice(hashIndex);
  const urlWithoutHash = hashIndex === -1 ? baseUrl : baseUrl.slice(0, hashIndex);

  // pathname과 쿼리 스트링 분리 — 해시와 동일하게 첫 구분자 기준으로 잘라
  // '?'가 여러 번 나와도 두 번째 이후 내용이 유실되지 않게 한다
  const queryIndex = urlWithoutHash.indexOf("?");
  const pathname = queryIndex === -1 ? urlWithoutHash : urlWithoutHash.slice(0, queryIndex);
  const existingQuery = queryIndex === -1 ? "" : urlWithoutHash.slice(queryIndex + 1);
  const searchParams = new URLSearchParams(existingQuery);

  // 새 파라미터 병합
  Object.entries(newParams).forEach(([key, value]) => {
    if (value === null || value === undefined) {
      // null/undefined → 파라미터 제거
      searchParams.delete(key);
    } else if (Array.isArray(value)) {
      // 배열 → 기존 값 제거 후 개별 추가
      searchParams.delete(key);
      value.forEach((item) => {
        if (item !== null && item !== undefined && item !== "") {
          searchParams.append(key, String(item));
        }
      });
    } else {
      searchParams.set(key, String(value));
    }
  });

  const queryString = searchParams.toString();
  const updatedUrl = queryString ? `${pathname}?${queryString}` : pathname;

  return `${updatedUrl}${hash}`;
};
