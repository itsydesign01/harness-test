/**
 * 타입 안전한 웹 스토리지 유틸리티
 *
 * localStorage와 sessionStorage를 안전하게 사용하기 위한 래퍼입니다.
 *
 * ## 해결하는 문제
 * 1. SSR 환경에서 window 접근 시 에러 방지
 * 2. JSON 직렬화/역직렬화 자동 처리
 * 3. try-catch로 Storage 접근 에러 처리 (시크릿 모드, 용량 초과 등)
 * 4. TypeScript 제네릭으로 타입 안전성 보장
 */

/**
 * 사용할 스토리지 객체를 반환합니다.
 * SSR 환경에서는 null을 반환합니다.
 */
const getStorage = (type: "local" | "session"): Storage | null => {
  if (typeof window === "undefined") return null;
  return type === "local" ? window.localStorage : window.sessionStorage;
};

/**
 * 스토리지에 값을 저장합니다.
 * 객체는 자동으로 JSON.stringify로 직렬화됩니다.
 *
 * @param key - 스토리지 키
 * @param value - 저장할 값 (문자열, 숫자, 객체, 배열 등)
 * @param storage - 사용할 스토리지 타입 (기본값: "local")
 *
 * @example
 * setStorageItem("user", { name: "홍길동", age: 30 })
 * setStorageItem("token", "abc123")
 * setStorageItem("tempData", data, "session")
 */
export const setStorageItem = <T>(key: string, value: T, storage: "local" | "session" = "local"): void => {
  try {
    const storageObj = getStorage(storage);
    if (!storageObj) return;

    const serialized = JSON.stringify(value);
    storageObj.setItem(key, serialized);
  } catch (error) {
    // 용량 초과(QuotaExceededError), 시크릿 모드 등
    console.error(`[storage.util] setStorageItem 실패 (key: ${key}):`, error);
  }
};

/**
 * 스토리지에서 값을 읽어옵니다.
 * JSON으로 파싱하며, 파싱에 실패하면(setStorageItem을 거치지 않은 평문 등) null을 반환합니다.
 *
 * @param key - 스토리지 키
 * @param storage - 사용할 스토리지 타입 (기본값: "local")
 * @returns 저장된 값 또는 null (값이 없거나 파싱/접근 에러 시)
 *
 * @example
 * const user = getStorageItem<{ name: string }>("user")
 * // { name: "홍길동" } | null
 *
 * const token = getStorageItem<string>("token")
 * // "abc123" | null
 *
 * const sessionData = getStorageItem<number[]>("data", "session")
 */
export const getStorageItem = <T>(key: string, storage: "local" | "session" = "local"): T | null => {
  try {
    const storageObj = getStorage(storage);
    if (!storageObj) return null;

    const item = storageObj.getItem(key);
    if (item === null) return null;

    return JSON.parse(item) as T;
  } catch {
    // JSON.parse 실패(평문 저장) 시 제네릭 T와의 타입 호환을 위해 null 반환
    return null;
  }
};

/**
 * 스토리지에서 항목을 삭제합니다.
 *
 * @param key - 삭제할 키
 * @param storage - 사용할 스토리지 타입 (기본값: "local")
 *
 * @example
 * removeStorageItem("user")
 * removeStorageItem("tempData", "session")
 */
export const removeStorageItem = (key: string, storage: "local" | "session" = "local"): void => {
  try {
    const storageObj = getStorage(storage);
    if (!storageObj) return;

    storageObj.removeItem(key);
  } catch (error) {
    console.error(`[storage.util] removeStorageItem 실패 (key: ${key}):`, error);
  }
};

/**
 * 스토리지를 완전히 비웁니다.
 *
 * 주의: 해당 도메인의 모든 스토리지 데이터가 삭제됩니다.
 * 특정 항목만 삭제하려면 removeStorageItem을 사용하세요.
 *
 * @param storage - 비울 스토리지 타입 (기본값: "local")
 *
 * @example
 * clearStorage() // localStorage 전체 삭제
 * clearStorage("session") // sessionStorage 전체 삭제
 */
export const clearStorage = (storage: "local" | "session" = "local"): void => {
  try {
    const storageObj = getStorage(storage);
    if (!storageObj) return;

    storageObj.clear();
  } catch (error) {
    console.error(`[storage.util] clearStorage 실패:`, error);
  }
};
