"use client";

/**
 * 인증 Mutation 훅 (쿠키 기반)
 *
 * FSD features 레이어 예제입니다.
 * 로그인 성공 시 토큰을 쿠키에 저장하고, Zustand의 isAuthenticated 플래그를 업데이트합니다.
 *
 * ⚠️ useLoginMutation(소셜 provider+code 교환)은 LoginForm.tsx의 이메일/비밀번호 스텁과
 * 서로 배선되지 않은 **별개의 대안 예제**입니다. 입력 계약 자체가 다르므로 이어붙이지 말고,
 * 프로젝트의 로그인 방식에 맞는 한쪽을 선택해 완성하고 나머지는 삭제하세요.
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { AUTH_COOKIE_KEYS } from "@/shared/constants/auth.constant";
import { QUERY_KEYS } from "@/shared/constants/query-keys.constant";
import { useAuthStore } from "@/shared/stores/auth.store";
import { setCookie } from "@/shared/utils/cookie.util";

import { login } from "./auth.api";

/** 소셜 로그인 mutation */
export const useLoginMutation = () => {
  const queryClient = useQueryClient();
  const setLoggedIn = useAuthStore((state) => state.login);

  return useMutation({
    mutationFn: login,
    onSuccess: (data) => {
      // 토큰을 쿠키에 저장 — 만료일은 서버 토큰 수명에 맞춰 조정한다 (기본값 365일에 맡기지 않는다)
      setCookie(AUTH_COOKIE_KEYS.ACCESS_TOKEN, data.accessToken, 1);
      setCookie(AUTH_COOKIE_KEYS.REFRESH_TOKEN, data.refreshToken, 30);

      // 유저 프로필은 쿠키에 넣지 않는다 — path=/ 쿠키는 모든 요청 헤더에 실려
      // 이메일·이름 같은 PII가 프록시/CDN 액세스 로그에 남는다. 조회는 useMeQuery로 한다.
      // (SSR에서 프로필이 필요하면 서버 계약에 맞춘 httpOnly 쿠키를 백엔드가 내려주도록 한다)

      // Zustand 인증 상태 업데이트
      setLoggedIn();
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUTH.all });
    },
  });
};

/** 로그아웃 mutation */
export const useLogoutMutation = () => {
  const queryClient = useQueryClient();
  const logout = useAuthStore((state) => state.logout);

  return useMutation({
    mutationFn: async () => {
      // TODO: 서버 세션 무효화를 먼저 호출할 것.
      //  클라이언트 쿠키만 지우면 서버의 refreshToken은 만료일까지 유효해 재발급이 계속 가능하다.
      //  API_ENDPOINTS.AUTH에 LOGOUT을 추가하고 auth.api.ts에 logout API 함수를 만든 뒤 여기서 호출:
      //  await logoutApi().catch(() => undefined);

      // logout()이 쿠키 삭제 + 상태 초기화를 모두 처리
      logout();
    },
    onSuccess: () => {
      queryClient.clear();
    },
  });
};
