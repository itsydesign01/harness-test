"use client";

// ============================================
// 1. Import
// ============================================
import { AdminMain, MainCard, type MainCardItem, TitleBar, type TitlesProps } from "@itandsy/design-system";

// ============================================
// 2. 상수 (컴포넌트 외부)
// ============================================

// TODO: 로그인 사용자의 소속(제휴단체명) 조회로 교체 (connect-api) — Figma 샘플 값
const SAMPLE_ORGANIZATION_NAME = "빌드인";

/** 타이틀 바 — "{소속} | 메인" (Figma CE00101: 드롭다운 버튼 없음) */
const TITLES: TitlesProps[] = [
  {
    count: 2,
    titlesProps: [
      { title: SAMPLE_ORGANIZATION_NAME, button: false },
      { title: "메인", button: false, divider: false },
    ],
  },
];

/**
 * 통계 카드 4종 (Figma CE00101 ①~④). 수치는 Figma 샘플 값이다.
 *
 * TODO: 대시보드 통계 조회로 교체 (connect-api)
 */
const CARDS: MainCardItem[] = [
  {
    // ① 안전관리 항목 생성 — 오늘 생성 건수 + 전일 대비 증감
    visible: true,
    props: {
      title: "안전관리 항목 생성",
      button: false,
      description: true,
      contents: [{ label: "오늘", summaryValue: 32, summaryUnit: "건", mainText: 14324, unit: "건" }],
    },
  },
  {
    // ② 원청 직원 수 — 자세히 → CF00101(본사 직원 목록)
    visible: true,
    props: {
      title: "원청 직원",
      description: true,
      contents: [{ mainText: 720, unit: "명" }],
      onClick: () => console.info("[MainDashboard] 자세히 클릭: 원청 직원"),
    },
  },
  {
    // ③ 하청 직원 수 — 자세히 → CF00201(협력사 직원 목록)
    visible: true,
    props: {
      title: "하청 직원",
      description: true,
      contents: [{ mainText: 901, unit: "명" }],
      onClick: () => console.info("[MainDashboard] 자세히 클릭: 하청 직원"),
    },
  },
  {
    // ④ 사내 협력업체 수 — 자세히 → CG00101(사내협력사 목록)
    visible: true,
    props: {
      title: "사내 협력업체",
      description: true,
      contents: [{ mainText: 32, unit: "개사" }],
      onClick: () => console.info("[MainDashboard] 자세히 클릭: 사내 협력업체"),
    },
  },
];

// ============================================
// 3. 컴포넌트
// ============================================

/**
 * 관리자 메인 대시보드 (CE00101)
 *
 * 타이틀 바("{소속} | 메인")와 통계 카드 4종을 DS `AdminMain` 템플릿에 배치한다.
 * 메인 페이지(`/`) 전용 컴포넌트라 페이지 폴더에 둔다.
 *
 * ## 사용 시 주의사항
 * - UI 단계 구현이다. 카드 수치·소속명은 Figma 샘플 값이고, "자세히" 클릭은 로그만 남긴다.
 *
 * @example
 * ```tsx
 * <MainDashboard />
 * ```
 */
const MainDashboard = () => {
  return (
    // h-full: AdminLayout 본문 영역(상단 바를 뺀 높이)을 채운다 — DS 기본 h-screen이면 상단 바만큼 넘친다.
    <AdminMain
      className="h-full"
      titleBar={<TitleBar titlesProps={TITLES} actions={false} />}
      mainCard={<MainCard cards={CARDS} />}
    />
  );
};

export default MainDashboard;
