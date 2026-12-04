"use client";

/**
 * 로그인 폼 예제 (react-hook-form + zod + 쿠키 기반 인증)
 *
 * useSearchParams를 사용하므로 페이지에서 <Suspense>로 감싸 렌더해야 한다.
 * 프로젝트에 맞게 로그인 방식(소셜/이메일)을 수정하세요.
 *
 * DS 폼 컴포넌트의 인라인 오류는 `negative` prop으로 넘긴다 — 오류 링(ring-status-negative)·
 * 아이콘·aria-invalid·aria-describedby를 DS가 함께 처리한다.
 * FieldErrorText(shared/ui)는 DS 폼 컴포넌트가 아닌 입력에만 쓴다.
 */

import { useRouter, useSearchParams } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import { SolidPrimary, TextField } from "@itandsy/design-system";
import { Controller, useForm } from "react-hook-form";

import { AUTH_COOKIE_KEYS, AUTH_REDIRECT_PARAM } from "@/shared/constants/auth.constant";
import { ROUTES } from "@/shared/constants/routes.constant";
import { type LoginFormValues, loginSchema } from "@/shared/schemas";
import { useAuthStore } from "@/shared/stores/auth.store";
import { setCookie } from "@/shared/utils/cookie.util";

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
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="mb-8 text-center text-heading1-bold text-label-normal">로그인</h1>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <Controller
            control={control}
            name="email"
            render={({ field: { ref, name, value, onChange: handleChange, onBlur: handleBlur } }) => (
              <TextField
                ref={ref}
                id="login-email"
                label="이메일"
                placeholder="email@example.com"
                autoComplete="email"
                value={value}
                onChange={handleChange}
                negative={errors.email?.message}
                inputProps={{
                  type: "email",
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
                placeholder="8자 이상"
                autoComplete="current-password"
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

          <SolidPrimary type="submit" size="large" fullWidth disable={isSubmitting} className="mt-2">
            {isSubmitting ? "로그인 중..." : "로그인"}
          </SolidPrimary>
        </form>
      </div>
    </div>
  );
};

export default LoginForm;
