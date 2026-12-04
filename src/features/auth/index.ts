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
 * `/login` 페이지는 AdminLoginForm(관리자 로그인 CD00101 + 가입 문의 CD00102, UI 단계)을 렌더합니다.
 * LoginForm은 페이지에서 빠졌지만 필드 오류 표시 패턴의 참고 예제(CLAUDE.md)로 남겨 둡니다.
 *
 * @example
 * import { useLoginMutation, useLogoutMutation } from "@/features/auth";
 */

export { default as AdminLoginForm } from "./AdminLoginForm";
export type { LoginRequest, LoginResponse } from "./auth.api";
export { login } from "./auth.api";
export { useLoginMutation, useLogoutMutation } from "./auth.mutation";
export { default as LoginForm } from "./LoginForm";
export { default as SignUpInquiryDialog } from "./SignUpInquiryDialog";
