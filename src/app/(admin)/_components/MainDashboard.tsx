"use client";

// ============================================
// 1. Import
// ============================================
import { AdminCard, type AdminCardProps, TitleBar, type TitlesProps } from "@itandsy/design-system";

import { TEMP_CUSTOMER_NAME } from "@/shared/constants/app.constant";

// ============================================
// 2. 상수 (컴포넌트 외부)
// ============================================
/** 타이틀 — '{고객사명} | 메인' */
const TITLES: TitlesProps[] = [
  {
    count: 2,
    titlesProps: [
      { title: TEMP_CUSTOMER_NAME, button: false },
      { title: "메인", button: false, divider: false },
    ],
  },
];

/**
 * 대시보드 카드 (CE00101).
 *
 * TODO: 수치는 Figma 샘플값 — 대시보드 통계 API 응답으로 교체 (connect-api)
 */
const CARDS: AdminCardProps[] = [
  {
    title: "안전관리 항목 생성",
    description: true,
    button: false,
    contents: [{ label: "오늘", summaryValue: 32, summaryUnit: "건", mainText: "14,324", unit: "건" }],
  },
  {
    title: "원청 직원",
    description: true,
    button: true,
    onClick: () => console.info("자세히 클릭: 원청 직원"),
    contents: [{ mainText: 720, unit: "명" }],
  },
  {
    title: "하청 직원",
    description: true,
    button: true,
    onClick: () => console.info("자세히 클릭: 하청 직원"),
    contents: [{ mainText: 901, unit: "명" }],
  },
  {
    title: "사내 협력업체",
    description: true,
    button: true,
    onClick: () => console.info("자세히 클릭: 사내 협력업체"),
    contents: [{ mainText: 32, unit: "개사" }],
  },
];

// ============================================
// 3. 컴포넌트
// ============================================
/**
 * 고객관리자 메인 대시보드 (CE00101).
 *
 * 타이틀 바와 통계 카드 4장(안전관리 항목 생성·원청 직원·하청 직원·사내 협력업체)을 보여 준다.
 *
 * ## 사용 시 주의사항
 * - DS `MainCard`는 뷰포트 기준(`useMediaQuery`)으로 열 수를 정해 사이드바와 함께 쓰면 1200~1540px에서 카드가 겹친다.
 *   그래서 DS `AdminCard`를 콘텐츠 폭 기준 Container Query 그리드(4열 → 2열 → 1열)로 직접 배치한다.
 * UI 단계라 '자세히' 클릭은 console.info만 한다.
 *
 * @example
 * ```tsx
 * <MainDashboard />
 * ```
 */
const MainDashboard = () => {
  return (
    <div className="flex flex-col gap-6">
      <TitleBar titlesProps={TITLES} actions={false} />
      <div className="@container">
        <ul className="grid grid-cols-1 gap-webResponsive-gutter-horizontal @2xl:grid-cols-2 @6xl:grid-cols-4">
          {CARDS.map((card) => (
            <li key={card.title} className="min-w-0">
              <AdminCard fullWidth {...card} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default MainDashboard;
