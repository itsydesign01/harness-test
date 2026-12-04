/**
 * 타입 가드 유틸리티
 *
 * 런타임 타입 검사를 위한 유틸리티 함수 모음입니다.
 * TypeScript의 타입 내로잉(narrowing)과 함께 사용합니다.
 *
 * ## 사용 시나리오
 * - Array.filter에서 null/undefined 제거 (타입 안전하게)
 * - 조건부 렌더링 전 값 검증
 * - API 응답 데이터 검증
 */

/**
 * null 또는 undefined가 아닌지 확인합니다.
 *
 * Array.filter에서 null/undefined를 제거할 때 유용합니다.
 * 기본 filter(Boolean)은 타입을 좁혀주지 않지만,
 * isNotNullish는 TypeScript가 타입을 정확히 추론합니다.
 *
 * @param value - 검사할 값
 * @returns null/undefined가 아니면 true
 *
 * @example
 * // filter(Boolean)의 문제
 * const items = [1, null, 2, undefined, 3];
 * const filtered1 = items.filter(Boolean);
 * // 타입: (number | null | undefined)[] — null 제거 안 됨
 *
 * // isNotNullish 사용
 * const filtered2 = items.filter(isNotNullish);
 * // 타입: number[] — 올바르게 추론!
 *
 * @example
 * // API 응답에서 null 제거
 * const users: (User | null)[] = await fetchUsers();
 * const validUsers = users.filter(isNotNullish);
 * // 타입: User[]
 */
export const isNotNullish = <T>(value: T | null | undefined): value is T => {
  return value !== null && value !== undefined;
};

/**
 * 비어있지 않은 문자열인지 확인합니다.
 *
 * null, undefined, 빈 문자열(""), 공백만 있는 문자열(" ")을
 * 모두 비어있는 것으로 취급합니다.
 *
 * @param value - 검사할 값 (any 타입 허용)
 * @returns 비어있지 않은 문자열이면 true
 *
 * @example
 * isNonEmptyString("hello") // true
 * isNonEmptyString("") // false
 * isNonEmptyString("  ") // false
 * isNonEmptyString(null) // false
 * isNonEmptyString(undefined) // false
 * isNonEmptyString(123) // false
 *
 * @example
 * // 조건부 렌더링에서 사용
 * if (isNonEmptyString(user.nickname)) {
 *   // user.nickname은 string 타입으로 좁혀짐
 *   return <span>{user.nickname}</span>;
 * }
 */
export const isNonEmptyString = (value: unknown): value is string => {
  return typeof value === "string" && value.trim().length > 0;
};

/**
 * 비어있지 않은 배열인지 확인합니다.
 *
 * 1개 이상의 요소가 있는 배열인지 확인하고,
 * TypeScript에서 `[T, ...T[]]` 타입으로 좁혀줍니다.
 * → 첫 번째 요소(array[0])에 안전하게 접근 가능
 *
 * @param value - 검사할 값 (any 타입 허용)
 * @returns 1개 이상 요소가 있는 배열이면 true
 *
 * @example
 * const items: number[] = [];
 *
 * if (isNonEmptyArray(items)) {
 *   // items는 [number, ...number[]] 타입으로 추론
 *   console.log(items[0]); // 안전하게 접근 가능
 * }
 *
 * @example
 * // API 응답 데이터 검증
 * const results = response.data.items;
 * if (isNonEmptyArray<Product>(results)) {
 *   const firstProduct = results[0]; // Product 타입
 * }
 */
export const isNonEmptyArray = <T>(value: unknown): value is [T, ...T[]] => {
  return Array.isArray(value) && value.length > 0;
};
