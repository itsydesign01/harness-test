"use client";

// ============================================
// 1. Import
// ============================================
import { AdminCard, type AdminCardContentProps, type TitlesProps } from "@itandsy/design-system";

import { AdminTitleSection } from "@/layouts/admin";

// ============================================
// 2. 상수 (컴포넌트 외부)
// ============================================

/** 클릭 핸들러 자리 — UI 단계라 로그만 남긴다 */
const logClick = (target: string) => () => console.info(`[MainView] ${target} 클릭`);

/** 타이틀 — 피그마 `빌드인 | 메인` */
const TITLES: TitlesProps[] = [
  {
    count: 2,
    titlesProps: [
      { title: "빌드인", button: false },
      { title: "메인", button: false, divider: false },
    ],
  },
];

/**
 * 메인 통계 카드 한 장의 표시 데이터
 */
type MainCardItem = {
  /** 카드 제목 */
  title: string;
  /** 헤더 우측 `자세히` 버튼 표시 여부 */
  button: boolean;
  /** 카드 본문(요약 줄 + 메인 수치) */
  contents: AdminCardContentProps[];
};

/**
 * 메인 카드 — 피그마 `메인 1`(CE00101)의 카드 4장. 수치는 시안 값이다.
 */
// TODO: 메인 통계 조회 API 응답으로 교체 (connect-api)
const MAIN_CARDS: MainCardItem[] = [
  {
    title: "안전관리 항목 생성",
    button: false,
    contents: [{ label: "오늘", summaryValue: 32, summaryUnit: "건", mainText: "14,324", unit: "건" }],
  },
  { title: "원청 직원", button: true, contents: [{ mainText: "720", unit: "명" }] },
  { title: "하청 직원", button: true, contents: [{ mainText: "901", unit: "명" }] },
  { title: "사내 협력업체", button: true, contents: [{ mainText: "32", unit: "개사" }] },
];

// ============================================
// 3. 컴포넌트
// ============================================

/**
 * 메인 화면(CE00101) — 타이틀 + 통계 카드 그리드.
 *
 * 피그마는 카드 2장씩 최소 552px 그룹으로 묶어 좁은 폭에서 가로 스크롤이 생기는 구조(DS `MainCard`)지만,
 * 요청에 따라 DS `AdminCard`를 CSS 그리드로 배치한다: xs 1열 / sm(600~) 2열 / detail-desktop(1366~) 4열.
 *
 * ## 사용 시 주의사항
 * - `자세히` 클릭은 UI 단계라 로그만 남긴다(디스크립션: CF00101·CF00201·CG00101로 이동).
 *
 * @example
 * ```tsx
 * <MainView />
 * ```
 */
const MainView = () => {
  // ============================================
  // 7. 렌더링
  // ============================================
  return (
    <>
      <AdminTitleSection titles={TITLES} />
      <section className="grid grid-cols-1 gap-webResponsive-gutter-horizontal px-webResponsive-margin pt-webResponsive-gutter-vertical pb-webResponsive-bottom sm:grid-cols-2 detail-desktop:grid-cols-4">
        {MAIN_CARDS.map((card) => (
          <AdminCard
            key={card.title}
            fullWidth
            description
            title={card.title}
            button={card.button}
            contents={card.contents}
            onClick={logClick(`${card.title} 자세히`)}
          />
        ))}
      </section>
    </>
  );
};

export default MainView;
