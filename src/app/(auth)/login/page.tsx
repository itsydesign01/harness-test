import { Suspense } from "react";

import type { Metadata } from "next";

import { env } from "@/shared/config";
import { ROUTES } from "@/shared/constants";

import { LoginForm } from "@/features/auth";

// page.tsx는 default export만 허용하는 lint 규칙과 Next의 metadata named export 규약을
// 함께 만족시키기 위해 선언과 export를 분리한다.
const metadata: Metadata = {
  title: "로그인",
  description: "이메일과 비밀번호로 로그인합니다.",
  // alternates를 재정의하지 않으면 루트 layout의 canonical(사이트 홈)을 통째로 상속한다 —
  // 하위 페이지는 자기 경로의 canonical을 반드시 선언한다.
  alternates: {
    canonical: `${env.NEXT_PUBLIC_SITE_URL}${env.NEXT_PUBLIC_BASE_PATH}${ROUTES.AUTH.LOGIN}`,
  },
};

export { metadata };

/**
 * 로그인 페이지 예제
 *
 * (auth) 그룹에는 레이아웃이 없으므로 Header, Footer가 표시되지 않습니다.
 * LoginForm이 useSearchParams를 사용하므로 <Suspense>로 감싸 CSR bailout을 격리합니다.
 */
const LoginPage = () => {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
};

export default LoginPage;
