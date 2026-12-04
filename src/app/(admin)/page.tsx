import type { Metadata } from "next";

import MainDashboard from "@/app/(admin)/MainDashboard";

// page.tsx는 default export만 허용하는 lint 규칙과 Next의 metadata named export 규약을
// 함께 만족시키기 위해 선언과 export를 분리한다.
// canonical은 루트 layout의 값(사이트 홈)을 그대로 상속한다 — 이 페이지가 곧 `/`다.
const metadata: Metadata = {
  title: "메인",
};

export { metadata };

/**
 * 관리자 메인 페이지 (`/`, CE00101)
 *
 * (admin) 그룹 레이아웃이 사이드 메뉴를 감싸고, 본문은 메인 대시보드를 렌더한다.
 */
const HomePage = () => {
  return <MainDashboard />;
};

export default HomePage;
