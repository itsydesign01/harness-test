"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 복원이 지연·실패해도 화면 숨김이 무기한 유지되지 않도록 하는 안전망 타임아웃 (ms)
 */
const RESTORE_TIMEOUT_MS = 1500;

/**
 * 스크롤 복원 훅의 파라미터 타입
 */
export type UseScrollRestoreParams = {
  /** 스크롤 위치를 저장·복원할 sessionStorage 키 (저장도 이 훅이 담당) */
  sessionStorageKey: string;
  /** 무한 스크롤 데이터 (데이터가 준비되었는지 확인용) */
  infiniteData: unknown;
  /** 모바일 아이템 배열 (데이터가 준비되었는지 확인용) */
  mobileItems: unknown[];
  /** 모바일 환경 여부 */
  isXs: boolean;
};

/**
 * 스크롤 복원 훅
 * 목록을 떠날 때 스크롤 위치를 저장하고, 뒤로가기로 돌아오면 그 위치를 복원합니다.
 * 저장과 복원을 모두 이 훅이 담당하므로 호출측에서 따로 저장할 필요가 없습니다.
 * 모바일 환경에서만 작동하며, 깜빡임 방지를 위해 복원 중에는 화면을 숨깁니다.
 *
 * ## 동작
 * - 추적: 스크롤 중 `window.scrollY`를 rAF로 스로틀링해 ref에 계속 기록
 * - 저장: 언마운트(목록 이탈) 시점에 마지막으로 기록된 값을 저장 (모바일 + 0 초과일 때만)
 * - 복원: 저장값이 있으면 화면을 숨긴 채 데이터 로딩을 기다렸다가 해당 위치로 스크롤
 * - 포기: 목록이 비었거나 안전망 타임아웃(1.5초)이 지나면 저장값·플래그를 정리하고 화면을 표시.
 *   늦게 도착한 데이터가 사용자의 스크롤을 되돌리지 않도록 복원 시도 자체를 종료합니다.
 *
 * 저장값을 미리 추적해 두는 이유: 언마운트 cleanup에서 `window.scrollY`를 읽으면 이미 늦습니다.
 * 라우팅 커밋의 mutation 단계에서 긴 목록 DOM이 제거되는 순간 브라우저가 scrollY를 새 문서
 * 높이로 클램프하고, 이어지는 layout 단계에서 Next의 layout-router가
 * `documentElement.scrollTop`을 0으로 되돌립니다. passive effect(useEffect) cleanup은 그 둘보다
 * 뒤에 실행되므로 항상 0(또는 클램프된 값)만 보게 됩니다.
 *
 * 화면 숨김은 마운트 후 useEffect에서 시작합니다 (hydration 안전 —
 * 초기 state에서 sessionStorage를 읽으면 서버/클라 첫 렌더가 어긋납니다).
 *
 * @param params - 스크롤 복원 파라미터
 * @returns isRestoringScroll - 스크롤 복원 중인지 여부 (화면 숨김용)
 */
export const useScrollRestore = ({
  sessionStorageKey,
  infiniteData,
  mobileItems,
  isXs,
}: UseScrollRestoreParams): boolean => {
  // 스크롤 복원이 끝났거나 포기되었는지 추적 (true면 더 이상 복원하지 않음)
  const hasRestoredScroll = useRef(false);

  // 화면 숨김 상태 (복원 대기 중에만 true)
  // 서버·클라 첫 렌더는 항상 false — sessionStorage 확인은 마운트 후에 수행
  const [isHiddenForRestore, setIsHiddenForRestore] = useState(false);

  // 모바일이 아니면 숨기지 않는다 — state를 effect에서 되돌리지 않고 파생값으로 계산
  const isRestoringScroll = isXs && isHiddenForRestore;

  // 언마운트 시점에 모바일 여부를 참조하기 위한 ref
  const isXsRef = useRef(isXs);
  useEffect(() => {
    isXsRef.current = isXs;
  });

  // 마지막으로 관측된 스크롤 위치 (언마운트 시 저장할 값)
  const lastScrollYRef = useRef(0);

  // 스크롤 위치를 rAF로 스로틀링해 계속 기록 (모바일 환경에서만)
  // 이 effect의 cleanup은 아래 저장 effect보다 먼저 실행되므로, 저장 시점에는
  // 마지막으로 커밋된 값이 그대로 남아 있다
  useEffect(() => {
    if (!isXs) return;

    let rafId: number | null = null;

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        lastScrollYRef.current = window.scrollY;
      });
    };

    lastScrollYRef.current = window.scrollY;
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [isXs]);

  // 마운트 후 저장된 위치가 있으면 화면 숨김 시작 (모바일 환경에서만)
  useEffect(() => {
    if (isXs && !hasRestoredScroll.current && sessionStorage.getItem(sessionStorageKey)) {
      setIsHiddenForRestore(true);
    }
  }, [isXs, sessionStorageKey]);

  // 안전망: 일정 시간 안에 복원이 끝나지 않으면 복원을 포기하고 화면 표시
  // 저장값과 플래그까지 함께 정리해야, 뒤늦게 데이터가 도착해도 스크롤을 되돌리지 않는다
  useEffect(() => {
    if (!isRestoringScroll) return;

    const timer = setTimeout(() => {
      hasRestoredScroll.current = true;
      sessionStorage.removeItem(sessionStorageKey);
      setIsHiddenForRestore(false);
    }, RESTORE_TIMEOUT_MS);

    return () => clearTimeout(timer);
  }, [isRestoringScroll, sessionStorageKey]);

  // 뒤로가기 시 스크롤 위치 복원 (모바일 환경에서만)
  useEffect(() => {
    // 모바일 환경이 아닐 때는 스크롤 복원하지 않음
    if (!isXs) return;

    // 이미 복원했거나 복원을 포기했으면 다시 실행하지 않음
    if (hasRestoredScroll.current) return;

    // sessionStorage에서 저장된 스크롤 위치 가져오기
    const savedScrollPosition = sessionStorage.getItem(sessionStorageKey);
    if (!savedScrollPosition) return;

    // 데이터 로딩은 끝났지만 결과가 비어 있으면 복원할 대상이 없음
    // → 저장 키 삭제 + 화면 숨김 해제 (무기한 숨김 방지)
    if (infiniteData && Array.isArray(mobileItems) && mobileItems.length === 0) {
      hasRestoredScroll.current = true;
      sessionStorage.removeItem(sessionStorageKey);
      requestAnimationFrame(() => {
        setIsHiddenForRestore(false);
      });
      return;
    }

    // 데이터가 로드되지 않았으면 스크롤 복원하지 않음
    if (!infiniteData || !Array.isArray(mobileItems) || mobileItems.length === 0) return;

    // DOM이 완전히 렌더링된 후 스크롤 위치 복원
    // requestAnimationFrame을 여러 번 사용하여 레이아웃이 완전히 완료된 후 실행
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          // 안전망 타임아웃이 그사이 복원을 포기했다면 사용자의 스크롤을 건드리지 않는다
          if (hasRestoredScroll.current) return;

          const restoredScrollY = Number(savedScrollPosition);
          window.scrollTo({
            top: restoredScrollY,
            behavior: "instant" as ScrollBehavior,
          });
          // 복원 직후 바로 목록을 떠나도 저장값이 유실되지 않도록 추적값을 즉시 맞춘다
          lastScrollYRef.current = restoredScrollY;
          // 복원 후 저장된 값 삭제 (다음 방문 시에는 초기화)
          sessionStorage.removeItem(sessionStorageKey);
          hasRestoredScroll.current = true;

          // 스크롤 복원 완료 - 화면 표시
          // 약간의 지연을 주어 스크롤이 완전히 적용된 후 화면을 보이게 함
          requestAnimationFrame(() => {
            setIsHiddenForRestore(false);
          });
        });
      });
    });
  }, [isXs, infiniteData, mobileItems, sessionStorageKey]);

  // 페이지를 떠날 때 마지막으로 관측된 스크롤 위치 저장 + 복원 플래그 리셋
  // (복원 대기 중이면 추적값이 0이므로 기존 저장값을 덮어쓰지 않는다)
  useEffect(() => {
    return () => {
      const scrollY = lastScrollYRef.current;

      if (isXsRef.current && scrollY > 0) {
        sessionStorage.setItem(sessionStorageKey, String(scrollY));
      }

      hasRestoredScroll.current = false;
    };
  }, [sessionStorageKey]);

  return isRestoringScroll;
};
