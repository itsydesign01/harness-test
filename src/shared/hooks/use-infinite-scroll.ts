"use client";

import { useEffect, useEffectEvent, useRef } from "react";

export interface UseInfiniteScrollParams {
  fetchNextPage: () => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  enabled?: boolean;
}

/**
 * 무한 스크롤 훅
 * @param fetchNextPage - 다음 페이지를 가져오는 함수
 * @param hasNextPage - 다음 페이지가 있는지 여부
 * @param isFetchingNextPage - 다음 페이지를 가져오는 중인지 여부
 * @param enabled - 무한 스크롤 활성화 여부
 */
export const useInfiniteScroll = ({
  fetchNextPage,
  hasNextPage,
  isFetchingNextPage,
  enabled = true,
}: UseInfiniteScrollParams) => {
  const observerTarget = useRef<HTMLDivElement>(null);

  // 비반응형(Effect Event) — 최신 상태를 읽되 effect를 재실행시키지 않아,
  // 페이지 로딩이 시작·종료될 때마다 IntersectionObserver를 폐기·재생성하지 않는다
  const handleIntersect = useEffectEvent((isIntersecting: boolean) => {
    // 마지막 요소가 뷰포트에 들어왔고, 다음 페이지가 있고, 로딩 중이 아닐 때
    if (isIntersecting && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  });

  useEffect(() => {
    if (!enabled) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        handleIntersect(entry?.isIntersecting ?? false);
      },
      {
        threshold: 0.1, // 10% 보이면 트리거
      }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [enabled]);

  return observerTarget;
};
