"use client";

/**
 * 고객관리자 로그인 폼 (CD00101 우측 영역 — react-hook-form + zod + 쿠키 기반 인증)
 *
 * '문의하기'를 누르면 가입 문의 다이얼로그(CD00102)를 연다.
 *
 * useSearchParams를 사용하므로 페이지에서 <Suspense>로 감싸 렌더해야 한다.
 * 프로젝트에 맞게 로그인 방식(소셜/이메일)을 수정하세요.
 *
 * DS 폼 컴포넌트의 인라인 오류는 `negative` prop으로 넘긴다 — 오류 링(ring-status-negative)·
 * 아이콘·aria-invalid·aria-describedby를 DS가 함께 처리한다.
 * FieldErrorText(shared/ui)는 DS 폼 컴포넌트가 아닌 입력에만 쓴다.
 */

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, TextField } from "@itandsy/design-system";
import { Controller, useForm } from "react-hook-form";

import { AUTH_COOKIE_KEYS, AUTH_REDIRECT_PARAM } from "@/shared/constants/auth.constant";
import { ROUTES } from "@/shared/constants/routes.constant";
import { type LoginFormValues, loginSchema } from "@/shared/schemas";
import { useAuthStore } from "@/shared/stores/auth.store";
import { setCookie } from "@/shared/utils/cookie.util";

import SignupInquiryDialog from "./SignupInquiryDialog";

/** 오픈 리다이렉트 방지 — "/"로 시작하는 내부 경로만 허용 ("//"·"/\"는 외부 도메인으로 해석될 수 있음) */
const getSafeRedirect = (value: string | null): string => {
  if (value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")) {
    return value;
  }
  return ROUTES.MAIN.HOME;
};

const LoginForm = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginFormValues) => {
    try {
      // TODO: 실제 로그인 API 호출로 교체
      console.info("로그인 시도:", data.email);

      // 예시: API 호출 후 쿠키에 토큰 저장
      // const response = await axiosInstance.post("/auth/login", data);
      // setCookie(AUTH_COOKIE_KEYS.ACCESS_TOKEN, response.data.accessToken, 1);
      // login(); // useAuthStore

      // 임시: 미들웨어 통과를 위한 테스트용 토큰 — 쿠키와 함께 스토어의 인증 플래그도 올린다.
      // (isAuthenticated를 구독하는 UI가 쿠키상 인증 상태와 어긋나지 않게 한다)
      setCookie(AUTH_COOKIE_KEYS.ACCESS_TOKEN, "dev-token", 1);
      useAuthStore.getState().login();

      router.replace(getSafeRedirect(searchParams.get(AUTH_REDIRECT_PARAM)));
    } catch (error) {
      console.error("로그인 실패:", error);
    }
  };

  return (
    <div className="flex w-full max-w-[496px] flex-col gap-5 px-webResponsive-margin pt-webResponsive-gutter-medium pb-webResponsive-bottom">
      <div className="flex items-center gap-2">
        <h1 className="shrink-0 text-subtitle1-bold text-label-normal">빌드인 관리자 페이지</h1>
        <span aria-hidden className="h-px min-w-0 flex-1 bg-primary-normal" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
        <div className="flex flex-col gap-5">
          <Controller
            control={control}
            name="email"
            render={({ field: { ref, name, value, onChange: handleChange, onBlur: handleBlur } }) => (
              <TextField
                ref={ref}
                id="login-email"
                label="아이디"
                placeholder="아이디를 입력해주세요"
                autoComplete="username"
                inputRadius="rounded-admin"
                value={value}
                onChange={handleChange}
                negative={errors.email?.message}
                inputProps={{
                  name,
                  onBlur: handleBlur,
                }}
              />
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field: { ref, name, value, onChange: handleChange, onBlur: handleBlur } }) => (
              <TextField
                ref={ref}
                id="login-password"
                label="비밀번호"
                placeholder="비밀번호를 입력해주세요"
                autoComplete="current-password"
                inputRadius="rounded-admin"
                rightIconButton2
                value={value}
                onChange={handleChange}
                negative={errors.password?.message}
                inputProps={{
                  name,
                  onBlur: handleBlur,
                }}
              />
            )}
          />
        </div>

        <Button type="submit" size="large" fullWidth disable={isSubmitting} className="rounded-admin">
          관리자 로그인
        </Button>
      </form>

      <div className="flex flex-wrap items-center gap-x-2">
        <p className="text-label1-normal-medium text-label-alternative">계정이 없으신가요? 가입 문의를 남겨주세요.</p>
        <Button
          type="button"
          variant="text"
          intent="assistive"
          size="small"
          className="underline"
          onClick={() => setIsInquiryOpen(true)}
        >
          문의하기
        </Button>
      </div>

      <SignupInquiryDialog open={isInquiryOpen} onOpenChange={setIsInquiryOpen} />
    </div>
  );
};

export default LoginForm;
