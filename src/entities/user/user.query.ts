"use client";

/**
 * 유저 React Query 훅
 *
 * FSD entities 레이어 예제입니다.
 * shared/constants의 QUERY_KEYS를 사용하여 캐시 키를 관리합니다.
 */

import { useQuery } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/shared/constants/query-keys.constant";

import { getMe, getUserProfile } from "./user.api";

/**
 * 현재 로그인한 유저 정보 쿼리
 *
 * 인증을 전제로 무조건 /auth/me를 호출하므로 proxy.ts가 인증을 보장하는 보호 라우트
 * (예: /profile)에서만 마운트합니다. 공개 라우트에도 렌더되는 공용 컴포넌트(헤더 등)에
 * 쓰려면 `enabled`(인증 상태) 가드를 추가해야 합니다 — 비로그인 상태로 호출되면
 * 401 → 리프레시 실패 → 쿠키 삭제·로그인 리다이렉트 부작용으로 이어집니다.
 */
export const useMeQuery = () => {
  return useQuery({
    queryKey: QUERY_KEYS.AUTH.me(),
    queryFn: getMe,
  });
};

/** 유저 프로필 상세 쿼리 */
export const useUserProfileQuery = (userId: string) => {
  return useQuery({
    queryKey: QUERY_KEYS.USERS.detail(userId),
    queryFn: () => getUserProfile(userId),
    enabled: !!userId,
  });
};
