"use client";

// ============================================
// 1. Import
// ============================================
import { useState } from "react";

import { AdminLogin, Login } from "@itandsy/design-system";

import loginIllustration from "@/assets/images/auth/login-illustration.webp";

import SignUpInquiryDialog from "./SignUpInquiryDialog";

// ============================================
// 2. 상수 (컴포넌트 외부)
// ============================================

/** 서비스명 — 좌측 타이틀("빌드인 관리자")과 폼 환영 문구에 쓰인다 */
const SERVICE_NAME = "빌드인";

/** 좌측 하단 저작권 표기 — "2026. Copyright© by ITAPPS Inc. All rights reserved" (Figma CD00101) */
const COPYRIGHT_COMPANY = "ITAPPS Inc";
const COPYRIGHT_YEAR = 2026;

// ============================================
// 3. 컴포넌트
// ============================================

/**
 * 관리자 로그인 폼 (CD00101)
 *
 * DS `AdminLogin`(아이디·비밀번호 폼) 좌측에 DS `Login`(일러스트·타이틀·저작권)을 배치하고,
 * 하단 가입 안내 링크로 가입 문의 다이얼로그(CD00102)를 연다.
 *
 * ## 사용 시 주의사항
 * - 폼 문구 일부(환영 문구·아이디 placeholder·가입 안내 줄)와 좌측 설명 문구는 DS에 고정돼 있어
 *   Figma 문구와 다르게 표시된다. 문구 prop은 DS에 추가돼야 한다.
 * - UI 단계 구현이다. 로그인 클릭은 로그만 남긴다(검증·API는 동작/API 단계).
 * - 일러스트는 Figma의 애니메이션 GIF(6.7MB)를 같은 프레임의 animated WebP(약 0.8MB)로 변환한 것이다.
 *
 * @example
 * ```tsx
 * // app/(auth)/login/page.tsx
 * <AdminLoginForm />
 * ```
 */
const AdminLoginForm = () => {
  // ============================================
  // 4. Hooks
  // ============================================
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);

  // ============================================
  // 5. 핸들러 함수
  // ============================================
  const handleLoginClick = () => {
    // TODO: 관리자 로그인 (동작/API 단계)
    console.info("[AdminLoginForm] 관리자 로그인 클릭");
  };

  // ============================================
  // 7. 렌더링
  // ============================================
  return (
    <>
      <AdminLogin
        firstSection={
          <Login
            titleCompany={SERVICE_NAME}
            copyrightCompany={COPYRIGHT_COMPANY}
            copyrightYear={COPYRIGHT_YEAR}
            gifUrl={loginIllustration.src}
          />
        }
        companyName={SERVICE_NAME}
        loginTitle="관리자 로그인"
        idValue={id}
        onIdValueChange={setId}
        passwordValue={password}
        onPasswordValueChange={setPassword}
        onLoginClick={handleLoginClick}
        onSignUpClick={() => setIsInquiryOpen(true)}
        // DS 루트는 h-full이라 부모가 높이를 줘야 좌측 영역이 화면 끝까지 찬다(Figma 1920×960).
        // 좌우 배치(md 이상)에서만 화면 높이로 고정하고, 세로 배치(모바일)는 콘텐츠 높이를 따른다.
        className="md:h-dvh"
      />
      <SignUpInquiryDialog open={isInquiryOpen} onOpenChange={setIsInquiryOpen} />
    </>
  );
};

export default AdminLoginForm;
