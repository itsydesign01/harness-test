"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * 같은 탭의 다른 훅 인스턴스에 변경을 알리는 커스텀 이벤트 이름
 *
 * 브라우저의 `storage` 이벤트는 값을 변경한 문서에는 발화하지 않으므로,
 * 같은 탭 안의 동기화는 이 이벤트로 별도 처리한다.
 */
const LOCAL_STORAGE_SYNC_EVENT = "local-storage-sync";

interface LocalStorageSyncDetail {
  key: string;
  /** 변경을 일으킨 인스턴스 (자기 자신의 이벤트를 무시하는 데 사용) */
  source: object;
}

const broadcastChange = (key: string, source: object): void => {
  window.dispatchEvent(new CustomEvent<LocalStorageSyncDetail>(LOCAL_STORAGE_SYNC_EVENT, { detail: { key, source } }));
};

/**
 * localStorage와 동기화되는 상태 관리 훅 (Local Storage Hook)
 *
 * useState와 동일한 인터페이스이면서 localStorage에 값을 자동 저장합니다.
 *
 * ## 핵심 기능
 * 1. hydration 안전: 첫 렌더는 서버·클라이언트 모두 initialValue로 동일하게 그리고,
 *    마운트 후 localStorage에 저장된 값으로 갱신 (SSR HTML과의 mismatch 없음)
 * 2. 자동 직렬화: 객체/배열 자동으로 JSON.stringify/parse
 * 3. 동기화: 다른 탭은 `storage` 이벤트로, 같은 탭의 다른 인스턴스는 커스텀 이벤트로 감지
 *    (같은 키를 여러 컴포넌트에서 써도 값이 어긋나지 않음)
 * 4. 에러 안전: JSON 파싱 실패 시 initialValue로 fallback
 *
 * ## useState와의 차이
 * - useState: 메모리에만 저장 (새로고침 시 초기화)
 * - useLocalStorage: localStorage에 저장 (새로고침에도 유지)
 *
 * ## 주의
 * - 저장된 값은 마운트 후 한 프레임 뒤에 반영되므로, 첫 렌더에서는 항상 initialValue가 보입니다.
 * - 다른 탭에서 localStorage.clear()가 호출되면(StorageEvent.key === null) initialValue로 동기화됩니다.
 *
 * @param key - localStorage 키
 * @param initialValue - 초기값 (localStorage에 값이 없을 때 사용)
 * @returns [저장된 값, 값 설정 함수, 값 삭제 함수]
 *
 * @example
 * // 테마 설정 저장
 * const [theme, setTheme, removeTheme] = useLocalStorage<"light" | "dark">(
 *   "app-theme",
 *   "light"
 * );
 *
 * // useState와 동일하게 사용
 * setTheme("dark");
 *
 * // 함수 업데이트도 지원
 * setTheme((prev) => prev === "light" ? "dark" : "light");
 *
 * // 저장된 값 삭제 (초기값으로 복원)
 * removeTheme();
 *
 * @example
 * // 최근 검색어 저장
 * const [recentSearches, setRecentSearches] = useLocalStorage<string[]>(
 *   "recent-searches",
 *   []
 * );
 *
 * const addSearch = (keyword: string) => {
 *   setRecentSearches((prev) => [keyword, ...prev.slice(0, 9)]);
 * };
 */
export const useLocalStorage = <T>(
  key: string,
  initialValue: T
): [T, (value: T | ((prev: T) => T)) => void, () => void] => {
  // ─── 초기값 설정 ───
  // 서버·클라이언트 첫 렌더가 항상 동일하도록 initialValue로 시작
  // (초기화 함수에서 localStorage를 읽으면 hydration mismatch 발생)
  const [storedValue, setStoredValue] = useState<T>(initialValue);

  // initialValue를 ref로 관리
  // → 인라인 객체/배열이 전달돼도 effect 재실행·재등록을 유발하지 않음
  const initialValueRef = useRef(initialValue);
  useEffect(() => {
    initialValueRef.current = initialValue;
  });

  // 최신 값을 즉시 읽기 위한 ref
  // → 함수형 업데이트를 setState 업데이터 밖에서 처리할 수 있어 저장 부수효과가 업데이터에 섞이지 않음
  const storedValueRef = useRef(storedValue);

  // 이 인스턴스가 발생시킨 동기화 이벤트를 식별하는 토큰
  const instanceRef = useRef({});

  const commit = useCallback((newValue: T) => {
    storedValueRef.current = newValue;
    setStoredValue(newValue);
  }, []);

  const readValue = useCallback((): T => {
    try {
      const item = window.localStorage.getItem(key);
      return item !== null ? (JSON.parse(item) as T) : initialValueRef.current;
    } catch {
      // JSON 파싱 실패 시 초기값 사용
      return initialValueRef.current;
    }
  }, [key]);

  // ─── 값 설정 함수 ───
  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      // 함수 업데이트 지원: setValue((prev) => prev + 1)
      const newValue = value instanceof Function ? value(storedValueRef.current) : value;

      commit(newValue);

      // localStorage에 저장 + 같은 탭의 다른 인스턴스에 알림
      try {
        window.localStorage.setItem(key, JSON.stringify(newValue));
        broadcastChange(key, instanceRef.current);
      } catch (error) {
        console.error(`[useLocalStorage] 저장 실패 (key: ${key}):`, error);
      }
    },
    [commit, key]
  );

  // ─── 값 삭제 함수 ───
  const removeValue = useCallback(() => {
    try {
      window.localStorage.removeItem(key);
      broadcastChange(key, instanceRef.current);
    } catch (error) {
      console.error(`[useLocalStorage] 삭제 실패 (key: ${key}):`, error);
    }
    commit(initialValueRef.current);
  }, [commit, key]);

  // ─── localStorage 구독 ───
  // 마운트 시 저장값 반영 + 이후 변경 감지
  // (다른 탭: storage 이벤트 / 같은 탭의 다른 인스턴스: 커스텀 이벤트)
  useEffect(() => {
    const syncFromStorage = () => {
      commit(readValue());
    };

    const handleStorageChange = (event: StorageEvent) => {
      // key가 null이면 다른 탭의 localStorage.clear() — 이 키도 함께 지워졌으므로 동기화 대상이다
      if (event.key !== null && event.key !== key) return;
      syncFromStorage();
    };

    const handleLocalChange = (event: Event) => {
      const detail = (event as CustomEvent<LocalStorageSyncDetail>).detail;
      // 자기 자신이 보낸 알림은 이미 반영된 상태이므로 무시
      if (detail.key !== key || detail.source === instanceRef.current) return;
      syncFromStorage();
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener(LOCAL_STORAGE_SYNC_EVENT, handleLocalChange);

    // 마운트 시점의 저장값 반영 (첫 렌더는 hydration 안전을 위해 initialValue로 그린다)
    syncFromStorage();

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener(LOCAL_STORAGE_SYNC_EVENT, handleLocalChange);
    };
  }, [commit, key, readValue]);

  return [storedValue, setValue, removeValue];
};
