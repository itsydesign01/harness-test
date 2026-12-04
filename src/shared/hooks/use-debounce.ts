"use client";

import { useEffect, useState } from "react";

/**
 * 디바운스 훅 (Debounce Hook)
 *
 * 값이 변경된 후 지정된 시간이 경과해야 최종 값을 반환합니다.
 * 검색 입력, API 호출 최적화 등에 사용합니다.
 *
 * ## 동작 원리
 * 1. value가 변경될 때마다 타이머 리셋
 * 2. delay(ms) 동안 추가 변경이 없으면 최종 값 반환
 * 3. 컴포넌트 언마운트 시 타이머 자동 정리
 *
 * ## 사용 시나리오
 * - 검색 입력: 타이핑 중에는 API 호출하지 않고, 입력 완료 후 호출
 * - 자동 저장: 입력 완료 후 일정 시간 뒤 저장
 * - 필터링: 필터 값 변경 완료 후 목록 갱신
 *
 * @param value - 디바운스할 값
 * @param delay - 지연 시간 (ms, 기본값: 300)
 * @returns 디바운스된 값
 *
 * @example
 * // 검색 입력 디바운스
 * const [searchTerm, setSearchTerm] = useState("");
 * const debouncedSearchTerm = useDebounce(searchTerm, 500);
 *
 * // debouncedSearchTerm이 변경될 때만 API 호출
 * useEffect(() => {
 *   if (debouncedSearchTerm) {
 *     fetchSearchResults(debouncedSearchTerm);
 *   }
 * }, [debouncedSearchTerm]);
 *
 * return <input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />;
 *
 * @example
 * // TanStack Query와 함께 사용
 * const [keyword, setKeyword] = useState("");
 * const debouncedKeyword = useDebounce(keyword, 300);
 *
 * const { data } = useQuery({
 *   queryKey: ["search", debouncedKeyword],
 *   queryFn: () => searchAPI(debouncedKeyword),
 *   enabled: debouncedKeyword.length > 0,
 * });
 */
export const useDebounce = <T>(value: T, delay = 300): T => {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    // delay 후에 값을 업데이트하는 타이머 설정
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // value 또는 delay가 변경되면 이전 타이머 정리
    // → 마지막 변경 후 delay(ms)가 경과해야 값이 업데이트됨
    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
};
