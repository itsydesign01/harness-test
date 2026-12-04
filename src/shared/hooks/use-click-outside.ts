"use client";

import { type RefObject, useEffect, useEffectEvent } from "react";

/**
 * 요소 외부 클릭 감지 훅 (Click Outside Hook)
 *
 * 지정된 요소 바깥을 클릭(또는 터치)했을 때 콜백 함수를 실행합니다.
 *
 * ## 사용 시나리오
 * - 드롭다운 메뉴: 외부 클릭 시 닫기
 * - 팝오버/툴팁: 외부 클릭 시 닫기
 * - 커스텀 셀렉트: 외부 클릭 시 닫기
 * - 모바일 사이드 메뉴: 외부 터치 시 닫기
 *
 * ## 구현 특징
 * - mousedown + touchstart 이벤트 모두 처리 (데스크톱 + 모바일)
 * - handler는 useEffectEvent로 감싸 리스너 재등록 없이 항상 최신 참조 사용
 * - enabled 옵션으로 조건부 활성화 (성능 최적화)
 *
 * @param ref - 감지 대상 요소의 ref
 * @param handler - 외부 클릭 시 실행할 콜백 함수
 * @param enabled - 감지 활성화 여부 (기본값: true)
 *
 * @example
 * // 드롭다운 메뉴
 * const dropdownRef = useRef<HTMLDivElement>(null);
 * const [isOpen, setIsOpen] = useState(false);
 *
 * // isOpen이 true일 때만 외부 클릭 감지 활성화
 * useClickOutside(dropdownRef, () => setIsOpen(false), isOpen);
 *
 * return (
 *   <div ref={dropdownRef}>
 *     <button onClick={() => setIsOpen(!isOpen)}>메뉴 열기</button>
 *     {isOpen && <DropdownMenu />}
 *   </div>
 * );
 *
 * @example
 * // 검색 자동완성
 * const searchRef = useRef<HTMLDivElement>(null);
 * const [showSuggestions, setShowSuggestions] = useState(false);
 *
 * useClickOutside(searchRef, () => setShowSuggestions(false), showSuggestions);
 */
export const useClickOutside = (
  ref: RefObject<HTMLElement | null>,
  handler: (event: MouseEvent | TouchEvent) => void,
  enabled = true
): void => {
  // handler는 비반응형(Effect Event)으로 취급 — 의존성 배열에서 제외해도 항상 최신 참조
  const onOutsideEvent = useEffectEvent(handler);

  useEffect(() => {
    // 비활성화 상태면 이벤트 리스너 등록하지 않음
    if (!enabled) return;

    const listener = (event: MouseEvent | TouchEvent) => {
      const el = ref.current;

      // ref가 없거나 ref 내부 클릭이면 무시
      if (!el || el.contains(event.target as Node)) {
        return;
      }

      // 외부 클릭 → 콜백 실행
      onOutsideEvent(event);
    };

    // mousedown: 데스크톱 클릭 감지
    // touchstart: 모바일 터치 감지
    // click 대신 mousedown/touchstart 사용 이유:
    // → click은 mouseup 시점에 발생하여 드래그 후 놓기가 외부 클릭으로 잘못 감지될 수 있음
    document.addEventListener("mousedown", listener);
    document.addEventListener("touchstart", listener);

    return () => {
      document.removeEventListener("mousedown", listener);
      document.removeEventListener("touchstart", listener);
    };
  }, [ref, enabled]);
};
