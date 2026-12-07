import { Suspense } from "react";

import type { Metadata } from "next";

import { env } from "@/shared/config";
import { ROUTES } from "@/shared/constants";

import { LoginForm } from "@/features/auth";

import LoginIntro from "./_components/LoginIntro";

// page.tsx는 default export만 허용하는 lint 규칙과 Next의 metadata named export 규약을
// 함께 만족시키기 위해 선언과 export를 분리한다.
const metadata: Metadata = {
  title: "로그인",
  description: "빌드인 관리자 페이지에 로그인합니다.",
  // alternates를 재정의하지 않으면 루트 layout의 canonical(사이트 홈)을 통째로 상속한다 —
  // 하위 페이지는 자기 경로의 canonical을 반드시 선언한다.
  alternates: {
    canonical: `${env.NEXT_PUBLIC_SITE_URL}${env.NEXT_PUBLIC_BASE_PATH}${ROUTES.AUTH.LOGIN}`,
  },
};

export { metadata };

/**
 * 고객관리자 로그인 페이지 (CD00101)
 *
 * 992px(md) 이상은 좌측 소개 + 우측 폼 2열, 그 미만은 폼만 보여 준다.
 * (auth) 그룹은 (admin) 그룹 밖이라 사이드 메뉴가 붙지 않는다.
 * LoginForm이 useSearchParams를 사용하므로 <Suspense>로 감싸 CSR bailout을 격리합니다.
 */
const LoginPage = () => {
  return (
    <div className="grid min-h-screen grid-cols-1 md:grid-cols-2">
      <div className="hidden md:flex">
        <LoginIntro />
      </div>
      <div className="flex items-center justify-center">
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
};

export default LoginPage;
