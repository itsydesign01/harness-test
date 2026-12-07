import type { ReactNode } from "react";

import { AdminLayout } from "@/layouts";

/**
 * 고객관리자 라우트 그룹 레이아웃 — 메인·직원 관리 화면에 사이드 메뉴를 씌운다.
 *
 * 로그인((auth) 그룹)은 이 그룹 밖이라 메뉴가 붙지 않는다.
 */
const AdminGroupLayout = ({ children }: { children: ReactNode }) => {
  return <AdminLayout>{children}</AdminLayout>;
};

export default AdminGroupLayout;
