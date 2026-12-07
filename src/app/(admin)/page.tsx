import type { Metadata } from "next";

import MainDashboard from "./_components/MainDashboard";

// page.tsx는 default export만 허용하는 lint 규칙과 Next의 metadata named export 규약을
// 함께 만족시키기 위해 선언과 export를 분리한다.
const metadata: Metadata = {
  title: "메인",
};

export { metadata };

/**
 * 고객관리자 메인 페이지 (CE00101)
 */
const MainPage = () => {
  return <MainDashboard />;
};

export default MainPage;
