"use client";

import { useLayoutEffect } from "react";

/**
 * 옵션 인터페이스
 */
export interface UseScrollLockOptions {
  /**
   * body에 추가할 클래스 이름
   *
   * 용도:
   * - CSS에서 모달/사이드메뉴 열림 상태를 감지
   * - 커스텀 스타일 적용 (globals.css의 body.dialog-open처럼 실제 잠금 스타일을 가질 수 있음)
   *
   * 주의: 스타일 잠금 카운터(lockCount)와는 별개로, className별 참조 카운트로 관리됨
   */
  className?: string;
}

/**
 * 현재 활성화된 스크롤 잠금 수 (모듈 레벨 카운터)
 *
 * 왜 카운터?
 * - 다이얼로그 위에 다이얼로그, 사이드메뉴 + 모달 등 잠금이 중첩될 수 있음
 * - 특정 클래스명("side-menu-open" 등) 스니핑은 클래스를 쓰는 소비자끼리만 동작
 * - 카운터는 어떤 조합이든 0→1 전이에서만 잠그고 1→0 전이에서만 해제
 */
let lockCount = 0;

/**
 * 스크롤 위치 비율 저장 (0~1) — 첫 잠금 시점 기준
 *
 * 왜 비율로 저장?
 * - 모달 내부에서 DOM 변경 시 페이지 높이 변경 가능
 * - 절대값(px)으로 저장하면 부정확한 위치로 복원됨
 *
 * 왜 모듈 레벨?
 * - 첫 잠금과 마지막 해제가 서로 다른 훅 인스턴스일 수 있음
 */
let savedScrollRatio = 0;

/**
 * className별 활성 잠금 수 (모듈 레벨 참조 카운트)
 *
 * 왜 카운트?
 * - 같은 className(기본 "dialog-open")을 쓰는 잠금이 중첩될 수 있음
 * - 무조건 add/remove하면 중첩 중 하나만 해제해도 클래스가 소실됨
 *   → globals.css의 body.dialog-open(overflow: hidden !important)이 함께 풀려 잠금이 깨짐
 * - 0→1 전이에서만 add, 1→0 전이에서만 remove
 */
const classNameLockCounts = new Map<string, number>();

/**
 * className 잠금 획득 (0→1 전이에서만 클래스 추가)
 */
const acquireBodyClass = (className: string): void => {
  const count = classNameLockCounts.get(className) ?? 0;
  classNameLockCounts.set(className, count + 1);

  if (count === 0) {
    document.body.classList.add(className);
  }
};

/**
 * className 잠금 해제 (1→0 전이에서만 클래스 제거)
 */
const releaseBodyClass = (className: string): void => {
  const count = classNameLockCounts.get(className) ?? 0;

  if (count <= 1) {
    classNameLockCounts.delete(className);
    document.body.classList.remove(className);
  } else {
    classNameLockCounts.set(className, count - 1);
  }
};

/**
 * 첫 번째 잠금 (0→1 전이): 위치 저장 + 스타일 적용
 */
const applyLockStyles = (): void => {
  // ── 1단계: 현재 스크롤 위치 저장 ──
  // 주의: 반드시 스타일 적용 전에 저장! (position: fixed 적용 후에는 scrollY가 0)
  const scrollY = window.scrollY;
  const scrollHeight = document.documentElement.scrollHeight;
  const clientHeight = document.documentElement.clientHeight;
  const maxScroll = scrollHeight - clientHeight;

  // 비율 저장 (maxScroll이 0이면 나누기 에러 방지)
  savedScrollRatio = maxScroll > 0 ? scrollY / maxScroll : 0;

  // ── 2단계: scrollbar-gutter 처리 ──
  // scrollbar-gutter: stable은 항상 스크롤바 공간을 예약하지만
  // overflow: hidden 적용 시 이 공간도 사라져 레이아웃 시프트 발생 가능
  // → 임시로 제거했다가 해제 시 복원
  const hasScroll = maxScroll > 0;
  const htmlElement = document.documentElement;
  const computedStyle = window.getComputedStyle(htmlElement);
  const hasScrollbarGutter = computedStyle.scrollbarGutter === "stable";

  if (hasScrollbarGutter && hasScroll) {
    htmlElement.setAttribute("data-original-scrollbar-gutter", htmlElement.style.scrollbarGutter || "stable");
    htmlElement.style.scrollbarGutter = "";
  }

  // ── 3단계: 스크롤바 너비 계산 ──
  // Chrome/Edge/Firefox: 약 15px, Safari: 0px (overlay scrollbar)
  const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

  // CSS 변수로 저장 (다른 컴포넌트에서 사용 가능)
  if (scrollbarWidth > 0) {
    document.documentElement.style.setProperty("--scrollbar-width", `${scrollbarWidth}px`);
  }

  // ── 4단계: padding-right 적용 (레이아웃 시프트 방지) ──
  // overflow: hidden으로 스크롤바가 사라지면 그 공간만큼 컨텐츠가 이동
  // → padding-right로 미리 공간 확보
  if (scrollbarWidth > 0 && (!hasScrollbarGutter || hasScroll)) {
    document.body.style.paddingRight = `${scrollbarWidth}px`;
  }

  // ── 5단계: position: fixed 적용 (스크롤 잠금) ──
  // fixed 적용 시 scrollY가 0으로 초기화되므로 top: -scrollY로 원래 위치 유지
  document.body.style.position = "fixed";
  document.body.style.top = `-${scrollY}px`;
  document.body.style.width = "100%";
  document.body.style.left = "0";
  document.body.style.right = "0";

  // ── 6단계: overflow: hidden 적용 (최종 잠금) ──
  // !important: Tailwind 등 다른 CSS와의 충돌 방지
  document.documentElement.style.setProperty("overflow", "hidden", "important");
};

/**
 * 마지막 잠금 해제 (1→0 전이): 스타일 제거 + 위치 복원
 */
const removeLockStyles = (): void => {
  // ── 1단계: 인라인 스타일 제거 ──
  document.body.style.removeProperty("position");
  document.body.style.removeProperty("top");
  document.body.style.removeProperty("width");
  document.body.style.removeProperty("left");
  document.body.style.removeProperty("right");
  document.body.style.removeProperty("padding-right");
  document.documentElement.style.removeProperty("overflow");
  document.documentElement.style.removeProperty("--scrollbar-width");

  // ── 2단계: scrollbar-gutter 복원 ──
  const htmlElement = document.documentElement;
  const originalScrollbarGutter = htmlElement.getAttribute("data-original-scrollbar-gutter");

  if (originalScrollbarGutter) {
    htmlElement.style.scrollbarGutter = originalScrollbarGutter;
    htmlElement.removeAttribute("data-original-scrollbar-gutter");
  }

  // ── 3단계: 스크롤 위치 복원 (비율 기반) ──
  // 동기 복원이 필수: requestAnimationFrame으로 미루면 같은 커밋 안에서 해제 직후
  // 재잠금될 때(StrictMode 이중 실행, 다이얼로그 교체) applyLockStyles가 scrollY=0을 읽어
  // savedScrollRatio가 0으로 오염된다.
  // scrollHeight를 읽는 순간 동기 리플로우가 강제되므로 스타일 제거 결과가 이미 반영돼 있다.
  const newScrollHeight = document.documentElement.scrollHeight;
  const newClientHeight = document.documentElement.clientHeight;
  const newMaxScroll = newScrollHeight - newClientHeight;

  // 예: 원래 50% 위치였다면 페이지 높이가 변해도 50% 위치로 복원
  window.scrollTo(0, savedScrollRatio * newMaxScroll);
};

/**
 * 스크롤 잠금 훅 (Scroll Lock Hook)
 *
 * 모달이나 사이드메뉴가 열릴 때 배경 스크롤을 막고 레이아웃 시프트를 방지합니다.
 *
 * ## 핵심 문제 해결
 *
 * 1. ✅ **배경 스크롤 방지**: position: fixed로 body 고정
 * 2. ✅ **레이아웃 시프트 방지**: padding-right로 스크롤바 공간 확보
 * 3. ✅ **스크롤 위치 복원**: 비율 기반으로 정확한 위치 복원
 * 4. ✅ **중첩 잠금 지원**: 모듈 레벨 카운터 — 첫 잠금(0→1)에서만 적용, 마지막 해제(1→0)에서만 복원
 * 5. ✅ **scrollbar-gutter 처리**: CSS 설정과 충돌 방지
 *
 * ## 동작 원리
 *
 * ### 잠금 시 (카운터 0→1):
 * 1. 현재 스크롤 위치를 비율로 저장 (scrollY / maxScroll)
 * 2. 스크롤바 너비 계산 → padding-right 적용 (레이아웃 시프트 방지)
 * 3. position: fixed + top: -scrollY → 스크롤 잠금 + 위치 유지
 * 4. overflow: hidden → 최종 잠금
 *
 * ### 해제 시 (카운터 1→0):
 * 1. 모든 인라인 스타일 제거
 * 2. 비율 기반으로 스크롤 위치를 동기 복원 (DOM 높이 변경 대응)
 *    → 해제 직후 같은 커밋에서 재잠금돼도 저장된 위치가 유지된다
 *
 * 중첩 잠금(카운터 2 이상)에서는 스타일을 건드리지 않으며, 클래스도 className별
 * 참조 카운트로 관리되어 마지막 해제 전까지 유지됩니다.
 *
 * @param isLocked - 스크롤을 잠글지 여부
 * @param options - 옵션 객체
 * @param options.className - body에 추가할 클래스 이름 (예: "modal-open")
 * @param isDialog - 다이얼로그 여부 (true면 스크롤 잠금 적용 안 함)
 *   → 브라우저 네이티브 <dialog> 사용 시 중복 방지
 *
 * @example
 * // 기본 사용법
 * const [isOpen, setIsOpen] = useState(false);
 * useScrollLock(isOpen, { className: "modal-open" });
 *
 * @example
 * // 다이얼로그 예외 처리
 * useScrollLock(isOpen, { className: "dialog-open" }, true);
 */
export const useScrollLock = (isLocked: boolean, options?: UseScrollLockOptions, isDialog?: boolean) => {
  // 옵션 추출
  const { className } = options || {};

  /**
   * useLayoutEffect 사용 이유:
   * - useEffect는 브라우저 페인트 후 실행 (비동기)
   * - useLayoutEffect는 브라우저 페인트 전 실행 (동기)
   *
   * 효과:
   * - 깜빡임 없이 부드러운 전환
   * - 레이아웃 시프트 최소화
   */
  useLayoutEffect(() => {
    // 브라우저 네이티브 <dialog>는 자체 스크롤 잠금 기능 보유 → 스킵
    if (isDialog || !isLocked) {
      return;
    }

    // ── 잠금 획득 ──
    lockCount += 1;

    // 클래스는 className별 참조 카운트로 관리 (같은 클래스의 중첩 잠금에서 조기 소실 방지)
    if (className) {
      acquireBodyClass(className);
    }

    // 첫 번째 잠금(0→1 전이)에서만 위치 저장 + 스타일 적용
    if (lockCount === 1) {
      applyLockStyles();
    }

    // ── 잠금 해제 (isLocked=false 전환 또는 언마운트 시) ──
    return () => {
      lockCount -= 1;

      if (className) {
        releaseBodyClass(className);
      }

      // 마지막 잠금 해제(1→0 전이)에서만 스타일 제거 + 위치 복원
      if (lockCount === 0) {
        removeLockStyles();
      }
    };
  }, [isLocked, className, isDialog]);
};
