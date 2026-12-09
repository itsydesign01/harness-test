import { type ReactNode } from "react";

import { AdminShell } from "@/layouts/admin";

/**
 * 관리자 라우트 그룹 레이아웃 — 메인·직원 관리 화면을 사이드 메뉴 셸로 감싼다.
 *
 * 인증 보호는 레이아웃이 아니라 `src/proxy.ts`가 맡는다(토큰 없으면 /login으로 리다이렉트).
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
