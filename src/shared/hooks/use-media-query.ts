"use client";

import { useSyncExternalStore } from "react";

/**
 * 브레이크포인트 타입 정의
 *
 * 이 프로젝트에서 실제로 적용되는 Tailwind 브레이크포인트와 동일한 값을 사용합니다.
 * @itandsy/design-system의 theme.css가 `--breakpoint-sm/md/lg`를 600/992/1200으로
 * 덮어쓰므로 Tailwind 기본값(640/768/1024)이 아닙니다. xl/2xl은 DS가 건드리지 않아 기본값 그대로.
 */
type BreakpointKey = "xs" | "sm" | "md" | "lg" | "xl" | "2xl";

interface BreakpointRange {
  min: string;
  max?: string;
}

// DS theme.css의 --breakpoint-* 값 기준 (sm 600 / md 992 / lg 1200) + Tailwind 기본 xl 1280 / 2xl 1536
// ⚠️ DS가 추가하는 detail-desktop(1366px)은 xl~2xl 구간과 겹쳐 배타적 사다리에 넣을 수 없으므로
//    CSS 전용(`detail-desktop:` variant)으로만 쓴다.
const breakpoints: Record<BreakpointKey, BreakpointRange> = {
  xs: { min: "0px", max: "599px" },
  sm: { min: "600px", max: "991px" },
  md: { min: "992px", max: "1199px" },
  lg: { min: "1200px", max: "1279px" },
  xl: { min: "1280px", max: "1535px" },
  "2xl": { min: "1536px" },
};

/** 미디어 쿼리 결과 타입 */
interface MediaQueryState {
  /** 0~599px */
  isXs: boolean;
  /** 600~991px */
  isSm: boolean;
  /** 992~1199px */
  isMd: boolean;
  /** 1200~1279px */
  isLg: boolean;
  /** 1280~1535px */
  isXl: boolean;
  /** 1536px~ */
  is2xl: boolean;
  /** 모바일 (0~991px, `md:` 미만 = xs + sm) */
  isMobile: boolean;
  /** 태블릿 (992~1199px, `md:` ~ `lg:` 미만) */
  isTablet: boolean;
  /** 데스크톱 (1200px~, `lg:` 이상 = lg + xl + 2xl) */
  isDesktop: boolean;
  /** 현재 브레이크포인트 */
  currentBreakpoint: BreakpointKey | null;
}

const createMediaQueryString = (range: BreakpointRange): string => {
  const minQuery = range.min ? `(min-width: ${range.min})` : "";
  const maxQuery = range.max ? `(max-width: ${range.max})` : "";

  if (minQuery && maxQuery) {
    return `${minQuery} and ${maxQuery}`;
  }

  return minQuery || maxQuery;
};

// 키별로 나열해 둔다 — 배열 인덱스 순서에 의존하지 않으므로 브레이크포인트를 추가·삭제해도
// computeState의 대응 관계가 어긋나지 않는다.
const mediaQueryStrings: Record<BreakpointKey, string> = {
  xs: createMediaQueryString(breakpoints.xs),
  sm: createMediaQueryString(breakpoints.sm),
  md: createMediaQueryString(breakpoints.md),
  lg: createMediaQueryString(breakpoints.lg),
  xl: createMediaQueryString(breakpoints.xl),
  "2xl": createMediaQueryString(breakpoints["2xl"]),
};

/**
 * 서버 스냅샷 (모두 false)
 *
 * 서버 렌더와 클라이언트 hydration 렌더가 이 값을 공유하므로
 * 서버·클라 첫 렌더 결과가 항상 동일합니다 (hydration mismatch 없음).
 * 실제 뷰포트 값은 hydration 직후 재렌더에서 반영됩니다.
 */
const serverSnapshot: MediaQueryState = {
  isXs: false,
  isSm: false,
  isMd: false,
  isLg: false,
  isXl: false,
  is2xl: false,
  isMobile: false,
  isTablet: false,
  isDesktop: false,
  currentBreakpoint: null,
};

// 구독(subscribe)과 스냅샷 계산(computeState)이 같은 MediaQueryList 캐시를 공유한다 —
// getSnapshot은 렌더마다 호출되므로(useSyncExternalStore 계약) 매번 window.matchMedia로
// 새 객체를 만들지 않는다. 모듈 평가 시점이 아니라 첫 접근 시점에 생성하는 이유:
// "use client" 모듈도 SSR 중에 모듈 스코프가 실행되므로 window를 즉시 참조하면 서버 렌더가 깨진다.
let mediaQueryLists: Record<BreakpointKey, MediaQueryList> | null = null;

const getMediaQueryLists = (): Record<BreakpointKey, MediaQueryList> => {
  mediaQueryLists ??= {
    xs: window.matchMedia(mediaQueryStrings.xs),
    sm: window.matchMedia(mediaQueryStrings.sm),
    md: window.matchMedia(mediaQueryStrings.md),
    lg: window.matchMedia(mediaQueryStrings.lg),
    xl: window.matchMedia(mediaQueryStrings.xl),
    "2xl": window.matchMedia(mediaQueryStrings["2xl"]),
  };
  return mediaQueryLists;
};

const computeState = (): MediaQueryState => {
  const lists = getMediaQueryLists();
  const isXs = lists.xs.matches;
  const isSm = lists.sm.matches;
  const isMd = lists.md.matches;
  const isLg = lists.lg.matches;
  const isXl = lists.xl.matches;
  const is2xl = lists["2xl"].matches;

  let currentBreakpoint: BreakpointKey | null = null;
  if (is2xl) currentBreakpoint = "2xl";
  else if (isXl) currentBreakpoint = "xl";
  else if (isLg) currentBreakpoint = "lg";
  else if (isMd) currentBreakpoint = "md";
  else if (isSm) currentBreakpoint = "sm";
  else if (isXs) currentBreakpoint = "xs";

  return {
    isXs,
    isSm,
    isMd,
    isLg,
    isXl,
    is2xl,
    isMobile: isXs || isSm,
    isTablet: isMd,
    isDesktop: isLg || isXl || is2xl,
    currentBreakpoint,
  };
};

// getSnapshot은 값이 변하지 않는 한 동일 참조를 반환해야 함 (useSyncExternalStore 요구사항)
// 브레이크포인트 구간은 상호 배타적이므로 currentBreakpoint 비교만으로 동등성 판단 가능
let cachedSnapshot: MediaQueryState | null = null;

const getSnapshot = (): MediaQueryState => {
  const next = computeState();
  if (cachedSnapshot && cachedSnapshot.currentBreakpoint === next.currentBreakpoint) {
    return cachedSnapshot;
  }
  cachedSnapshot = next;
  return next;
};

const getServerSnapshot = (): MediaQueryState => serverSnapshot;

const subscribe = (onStoreChange: () => void): (() => void) => {
  const queries = Object.values(getMediaQueryLists());

  queries.forEach((query) => {
    query.addEventListener("change", onStoreChange);
  });

  return () => {
    queries.forEach((query) => {
      query.removeEventListener("change", onStoreChange);
    });
  };
};

/**
 * 반응형 미디어 쿼리 훅 (Media Query Hook)
 *
 * 이 프로젝트에 실제로 적용되는 Tailwind 브레이크포인트(= DS theme.css가 재정의한 값)
 * 기준으로 현재 화면 크기를 감지합니다. JS 분기와 `sm:`/`md:`/`lg:` CSS 분기가 같은 지점에서 갈립니다.
 *
 * 단, 전환 경계값만 같고 유지 범위 의미론은 다릅니다 — isSm 등 각 값은 해당 구간에서만
 * true인 배타적 밴드라서, min-width 누적형인 Tailwind `sm:`(600px 이상 전체에서 계속 적용)과
 * 달리 상위 구간(md/lg/…)에서는 다시 false가 됩니다. CSS `sm:` 유틸리티의 JS 대체물로
 * 쓰려면 isSm이 아니라 "sm 이상" 그룹(예: !isXs)으로 분기해야 합니다.
 *
 * ## 브레이크포인트
 * - xs: 0~599px
 * - sm: 600~991px
 * - md: 992~1199px
 * - lg: 1200~1279px
 * - xl: 1280~1535px
 * - 2xl: 1536px~
 *
 * ## 편의 그룹
 * - isMobile: xs + sm (0~991px)
 * - isTablet: md (992~1199px)
 * - isDesktop: lg + xl + 2xl (1200px~)
 *
 * ## SSR 주의
 * 서버 렌더와 클라이언트 첫 렌더(hydration)에서는 모든 값이 false입니다.
 * 실제 뷰포트 값은 hydration 직후 재렌더에서 반영되므로,
 * 이 값으로 레이아웃을 통째로 분기하면 첫 프레임에 잘못된 레이아웃이 잠깐 보일 수 있습니다.
 * 가능하면 CSS 미디어 쿼리(Tailwind `sm:`/`md:` 등)로 처리하고,
 * JS 분기가 꼭 필요한 경우에만 사용하세요.
 *
 * @returns 현재 활성화된 미디어 쿼리 상태
 *
 * @example
 * const { isMobile, isDesktop, currentBreakpoint } = useMediaQuery();
 *
 * // 주의: 첫 렌더에서는 isMobile/isDesktop 모두 false (SSR 스냅샷)
 * if (isMobile) return <MobileLayout />;
 * if (isDesktop) return <DesktopLayout />;
 */
export const useMediaQuery = (): MediaQueryState => {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
};
