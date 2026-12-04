"use client";

import { type RefObject, useEffect, useEffectEvent } from "react";

/**
 * 이벤트 리스너 훅 (Event Listener Hook)
 *
 * window, document, 또는 특정 요소에 이벤트 리스너를 안전하게 등록합니다.
 * 컴포넌트 언마운트 시 자동으로 정리됩니다.
 *
 * ## 핵심 특징
 * 1. 타입 안전: WindowEventMap 기반 자동 타입 추론
 * 2. 자동 정리: useEffect cleanup에서 리스너 해제
 * 3. 안정된 참조: handler를 useEffectEvent로 감싸 불필요한 재등록 방지
 * 4. 유연한 대상: window, document, 또는 특정 HTML 요소
 *
 * ## 사용 시나리오
 * - 윈도우 스크롤 이벤트 감지
 * - 키보드 이벤트 처리
 * - 리사이즈 이벤트 감지
 * - 특정 요소의 클릭/포커스 이벤트
 *
 * ## element 대상 규칙
 * - 생략 또는 null: window에 등록
 * - ref 전달: ref.current 요소에 등록. 단 effect 실행 시점에 current가 null이면
 *   (아직 미마운트) window로 폴백하지 않고 등록을 **스킵**합니다.
 *   조건부 렌더 요소는 마운트가 리렌더를 동반하도록 state로 제어하세요.
 *
 * @param eventName - 이벤트 이름 (예: "click", "scroll", "keydown")
 * @param handler - 이벤트 핸들러 함수
 * @param element - 이벤트 대상 (기본값: window). null이면 window 사용
 * @param options - addEventListener 옵션 (passive, capture 등)
 *
 * @example
 * // 윈도우 스크롤 이벤트 감지
 * useEventListener("scroll", (event) => {
 *   console.log("스크롤 위치:", window.scrollY);
 * });
 *
 * @example
 * // 키보드 이벤트 감지
 * useEventListener("keydown", (event) => {
 *   if (event.key === "Escape") {
 *     closeModal();
 *   }
 * });
 *
 * @example
 * // 특정 요소의 클릭 이벤트 감지
 * const buttonRef = useRef<HTMLButtonElement>(null);
 * useEventListener("click", handleClick, buttonRef);
 *
 * @example
 * // passive 옵션 사용 (스크롤 성능 최적화)
 * useEventListener("scroll", handleScroll, null, { passive: true });
 */
export const useEventListener = <K extends keyof WindowEventMap>(
  eventName: K,
  handler: (event: WindowEventMap[K]) => void,
  element?: RefObject<HTMLElement | null> | null,
  options?: boolean | AddEventListenerOptions
): void => {
  // handler는 비반응형(Effect Event)으로 취급
  // → useEffect의 의존성에서 제외해도 항상 최신 handler를 호출
  const onEvent = useEffectEvent(handler);

  // options를 원시값으로 분해
  // → 인라인 객체({ passive: true } 등)가 매 렌더 새 참조여도 재등록되지 않음
  const isBooleanOptions = typeof options === "boolean";
  const capture = isBooleanOptions ? options : options?.capture;
  const passive = isBooleanOptions ? undefined : options?.passive;
  const once = isBooleanOptions ? undefined : options?.once;

  useEffect(() => {
    // 이벤트 대상 결정: element 생략/null이면 window, ref면 해당 요소
    const targetElement = element ? element.current : window;

    // ref가 명시 전달됐는데 아직 마운트 전(current === null)이면 스킵 (window 폴백 금지)
    if (!targetElement) return;

    const listenerOptions: AddEventListenerOptions | undefined =
      capture === undefined && passive === undefined && once === undefined ? undefined : { capture, passive, once };

    // 래퍼 함수: 항상 최신 handler를 호출
    const eventListener = (event: Event) => {
      onEvent(event as WindowEventMap[K]);
    };

    targetElement.addEventListener(eventName, eventListener, listenerOptions);

    return () => {
      targetElement.removeEventListener(eventName, eventListener, listenerOptions);
    };
  }, [eventName, element, capture, passive, once]);
};
