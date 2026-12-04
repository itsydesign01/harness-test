"use client";

import { useCallback, useState } from "react";

/**
 * 토글 훅 반환 타입
 */
export interface UseToggleReturn {
  /** 현재 토글 상태 */
  value: boolean;
  /** 토글 (true ↔ false) */
  toggle: () => void;
  /** true로 설정 */
  setTrue: () => void;
  /** false로 설정 */
  setFalse: () => void;
  /** 직접 값 설정 */
  setValue: (value: boolean) => void;
}

/**
 * Boolean 상태 토글 훅 (Toggle Hook)
 *
 * useState(false) + setState(prev => !prev) 보일러플레이트를 줄여줍니다.
 * 안정된 참조의 콜백 함수들을 제공하여 불필요한 리렌더링을 방지합니다.
 *
 * ## 사용 시나리오
 * - 모달/드로어 열기/닫기
 * - 비밀번호 표시/숨김
 * - 아코디언 펼침/접힘
 * - 사이드바 열기/닫기
 * - 토스트/알림 표시/숨김
 *
 * ## useCallback 사용 이유
 * - toggle, setTrue, setFalse가 매 렌더링마다 새로 생성되지 않음
 * - 자식 컴포넌트에 props로 전달해도 불필요한 리렌더링 없음
 * - React.memo와 함께 사용 시 성능 이점
 *
 * @param initialValue - 초기값 (기본값: false)
 * @returns 토글 상태와 제어 함수들
 *
 * @example
 * // 모달 열기/닫기
 * const { value: isOpen, toggle, setFalse: close } = useToggle();
 *
 * return (
 *   <>
 *     <button onClick={toggle}>메뉴</button>
 *     {isOpen && <Menu onClose={close} />}
 *   </>
 * );
 *
 * @example
 * // 비밀번호 표시/숨김
 * const { value: showPassword, toggle: togglePassword } = useToggle(false);
 *
 * return (
 *   <div>
 *     <input type={showPassword ? "text" : "password"} />
 *     <button onClick={togglePassword}>
 *       {showPassword ? "숨기기" : "보기"}
 *     </button>
 *   </div>
 * );
 *
 * @example
 * // 아코디언
 * const { value: isExpanded, toggle: toggleExpand } = useToggle(false);
 *
 * return (
 *   <div>
 *     <button onClick={toggleExpand}>
 *       {isExpanded ? "접기" : "펼치기"}
 *     </button>
 *     {isExpanded && <AccordionContent />}
 *   </div>
 * );
 */
export const useToggle = (initialValue = false): UseToggleReturn => {
  const [value, setValue] = useState(initialValue);

  const toggle = useCallback(() => setValue((prev) => !prev), []);
  const setTrue = useCallback(() => setValue(true), []);
  const setFalse = useCallback(() => setValue(false), []);

  return { value, toggle, setTrue, setFalse, setValue };
};
