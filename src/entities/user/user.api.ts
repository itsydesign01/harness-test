/**
 * 유저 API 함수
 *
 * FSD entities 레이어 예제입니다.
 * shared/lib의 axios 인스턴스와 shared/constants의 엔드포인트를 사용합니다.
 *
 * ⚠️ axiosInstance는 브라우저 전용(상대 baseURL + document.cookie 토큰)이므로
 * 이 함수들은 Server Component에서 직접 await할 수 없습니다. 클라이언트 훅(user.query.ts)으로 호출하세요.
 */

import { API_ENDPOINTS } from "@/shared/constants";
import { axiosInstance } from "@/shared/lib/axios";
import type { ApiResponse } from "@/shared/types/common.type";

import type { User, UserProfile } from "./user.type";

/** 현재 로그인한 유저 정보 조회 */
export const getMe = async (): Promise<User> => {
  const { data } = await axiosInstance.get<ApiResponse<User>>(API_ENDPOINTS.AUTH.ME);
  return data.data;
};

/**
 * 유저 프로필 상세 조회
 *
 * axios는 경로를 인코딩하지 않으므로 동적 세그먼트는 직접 인코딩한다
 * (`me/settings` 같은 값이 그대로 들어가면 다른 엔드포인트를 호출하게 된다).
 */
export const getUserProfile = async (userId: string): Promise<UserProfile> => {
  const { data } = await axiosInstance.get<ApiResponse<UserProfile>>(
    API_ENDPOINTS.USER.DETAIL(encodeURIComponent(userId))
  );
  return data.data;
};
