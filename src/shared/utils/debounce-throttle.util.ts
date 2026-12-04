/**
 * 디바운스 & 쓰로틀 유틸리티
 *
 * 이벤트 핸들러의 호출 빈도를 제어하여 성능을 최적화합니다.
 *
 * ## 디바운스 vs 쓰로틀
 * - 디바운스: 마지막 호출 후 delay 경과 시 1번 실행 (검색 입력)
 * - 쓰로틀: interval 간격으로 최대 1번 실행 (스크롤 이벤트)
 *
 * ## 사용 시나리오
 * - 디바운스: 검색 입력, 자동 저장, 윈도우 리사이즈 후 레이아웃 계산
 * - 쓰로틀: 스크롤 이벤트, 마우스 이동 추적, 실시간 위치 업데이트
 */

// ─── 타입 정의 ───

/** cancel 메서드가 포함된 디바운스/쓰로틀 함수 타입 */
type DebouncedFunction<T extends (...args: never[]) => unknown> = ((...args: Parameters<T>) => void) & {
  /** 예약된 실행을 취소합니다 */
  cancel: () => void;
};

// ─── 디바운스 ───

/**
 * 디바운스 함수
 *
 * 마지막 호출 후 지정된 시간이 경과해야 실행됩니다.
 * 대기 중 새 호출이 들어오면 타이머가 리셋됩니다.
 *
 * @param fn - 디바운스할 함수
 * @param delay - 지연 시간 (ms, 기본값: 300)
 * @returns 디바운스된 함수 (cancel 메서드 포함)
 *
 * @example
 * // 검색 입력 디바운스
 * const debouncedSearch = debounce((query: string) => {
 *   fetchSearchResults(query);
 * }, 300);
 *
 * inputElement.addEventListener("input", (e) => {
 *   debouncedSearch(e.target.value);
 * });
 *
 * // 컴포넌트 언마운트 시 정리
 * debouncedSearch.cancel();
 *
 * @example
 * // 윈도우 리사이즈 후 레이아웃 계산
 * const debouncedResize = debounce(() => {
 *   recalculateLayout();
 * }, 200);
 *
 * window.addEventListener("resize", debouncedResize);
 */
export const debounce = <T extends (...args: never[]) => unknown>(fn: T, delay = 300): DebouncedFunction<T> => {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  const debounced = (...args: Parameters<T>) => {
    // 이전 타이머 취소
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }

    // 새 타이머 설정
    timeoutId = setTimeout(() => {
      fn(...args);
      timeoutId = null;
    }, delay);
  };

  // cancel 메서드: 예약된 실행 취소
  debounced.cancel = () => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  };

  return debounced;
};

// ─── 쓰로틀 ───

/**
 * 쓰로틀 함수
 *
 * 지정된 시간 간격으로 최대 1번만 실행됩니다.
 * 첫 호출은 즉시 실행되고, 이후 interval이 경과할 때까지 추가 호출은 무시됩니다.
 *
 * @param fn - 쓰로틀할 함수
 * @param interval - 실행 간격 (ms, 기본값: 300)
 * @returns 쓰로틀된 함수 (cancel 메서드 포함)
 *
 * @example
 * // 스크롤 이벤트 쓰로틀
 * const throttledScroll = throttle(() => {
 *   updateScrollPosition();
 * }, 100);
 *
 * window.addEventListener("scroll", throttledScroll);
 *
 * @example
 * // 마우스 이동 추적
 * const throttledMouseMove = throttle((x: number, y: number) => {
 *   trackPosition(x, y);
 * }, 50);
 */
export const throttle = <T extends (...args: never[]) => unknown>(fn: T, interval = 300): DebouncedFunction<T> => {
  let lastExecutedAt = 0;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  const throttled = (...args: Parameters<T>) => {
    const now = Date.now();
    const timeSinceLastExecution = now - lastExecutedAt;

    if (timeSinceLastExecution >= interval) {
      // interval 경과 → 즉시 실행
      fn(...args);
      lastExecutedAt = now;
    } else {
      // interval 미경과 → 남은 시간 후 실행 예약
      // 이미 예약된 실행이 있으면 취소 후 새로 예약
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }

      timeoutId = setTimeout(() => {
        fn(...args);
        lastExecutedAt = Date.now();
        timeoutId = null;
      }, interval - timeSinceLastExecution);
    }
  };

  throttled.cancel = () => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  };

  return throttled;
};
