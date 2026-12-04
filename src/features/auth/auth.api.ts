/**
 * 인증 API 함수 (변경)
 *
 * FSD features 레이어 예제입니다.
 * shared/lib의 axios 인스턴스와 shared/constants의 엔드포인트를 사용합니다.
 *
 * ⚠️ axiosInstance는 브라우저 전용(상대 baseURL + document.cookie 토큰)이므로
 * 이 함수들은 Server Component에서 직접 await할 수 없습니다. 클라이언트 훅(auth.mutation.ts)으로 호출하세요.
 */

import { API_ENDPOINTS } from "@/shared/constants";
import { axiosInstance } from "@/shared/lib/axios";
import type { ApiResponse } from "@/shared/types/common.type";

import type { User } from "@/entities/user";

export interface LoginRequest {
  provider: "kakao" | "apple" | "naver" | "google";
  code: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

/** 소셜 로그인 — provider별 엔드포인트로 인가 코드를 교환 */
export const login = async (request: LoginRequest): Promise<LoginResponse> => {
  const { data } = await axiosInstance.post<ApiResponse<LoginResponse>>(
    API_ENDPOINTS.AUTH.SOCIAL[request.provider.toUpperCase() as keyof typeof API_ENDPOINTS.AUTH.SOCIAL],
    { code: request.code }
  );
  return data.data;
};
