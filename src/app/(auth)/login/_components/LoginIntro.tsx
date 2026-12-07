import Image from "next/image";

import loginIllustration from "@/assets/images/auth/login-illustration.gif";

/**
 * 로그인 좌측 소개 영역 (CD00101).
 *
 * 노트북 일러스트(GIF)·'빌드인 관리자'·소개 문구·copyright를 primary 8% 배경 위에 보여 준다.
 * DS `Login`은 문구가 고정돼 디자인 문구와 달라 쓰지 않고, 같은 자리를 토큰으로 조합했다.
 *
 * @example
 * ```tsx
 * <LoginIntro />
 * ```
 */
const LoginIntro = () => {
  return (
    <section className="flex w-full flex-col items-center justify-center gap-webResponsive-content-vertical-margin bg-primary-normal/8 px-webResponsive-margin pt-webResponsive-top pb-webResponsive-bottom">
      <div className="flex flex-1 flex-col items-center justify-center gap-3">
        <Image src={loginIllustration} alt="" unoptimized priority className="h-auto max-h-[400px] w-auto max-w-full" />
        <p className="text-center text-heading3-bold text-primary-normal">빌드인 관리자</p>
        <p className="text-center text-body1-reading-regular text-label-neutral">
          직원과 협력사가 함께하는
          <br />
          현장의 안전 현황을 한곳에서 살펴보세요
        </p>
      </div>
      <p className="text-center text-label1-normal-regular text-label-assistive">
        2026. Copyright© by ITAPPS Inc. All rights reserved
      </p>
    </section>
  );
};

export default LoginIntro;
