/**
 * Auth Feature - barrel export
 *
 * FSD features 레이어 예제입니다.
 * entities(user)의 타입과 shared의 유틸을 조합하여 인증 기능을 구성합니다.
 *
 * ⚠️ useLoginMutation(소셜 로그인)과 LoginForm(이메일/비밀번호 스텁)은 서로 배선되지 않은
 * **별개의 대안 예제**입니다. 이 바렐만 보고 useLoginMutation을 이미 배선된 정본으로 오인하지
 * 마세요 — 프로젝트에 맞는 한쪽을 선택해 완성하고 나머지는 삭제합니다.
 *
 * @example
 * import { useLoginMutation, useLogoutMutation } from "@/features/auth";
 */

export type { LoginRequest, LoginResponse } from "./auth.api";
export { login } from "./auth.api";
export { useLoginMutation, useLogoutMutation } from "./auth.mutation";
export { default as LoginForm } from "./LoginForm";
