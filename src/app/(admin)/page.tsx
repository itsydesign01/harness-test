import type { Metadata } from "next";

import { env } from "@/shared/config";
import { ROUTES } from "@/shared/constants";

import MainView from "./_components/MainView";

// page.tsx는 default export만 허용하는 lint 규칙과 Next의 metadata named export 규약을
// 함께 만족시키기 위해 선언과 export를 분리한다.
const metadata: Metadata = {
  title: "메인",
  alternates: {
    canonical: `${env.NEXT_PUBLIC_SITE_URL}${env.NEXT_PUBLIC_BASE_PATH}${ROUTES.MAIN.HOME}`,
  },
};

export { metadata };

/**
 * 메인 페이지 (CE00101) — `/`
 */
export default function MainPage() {
  return <MainView />;
}
