import { AdminLayout } from "@/layouts";

/**
 * 관리자 라우트 그룹 레이아웃
 *
 * `/`(메인)·`/employees/*`(직원 관리) 등 로그인 이후 관리자 화면을 사이드 메뉴 셸로 감싼다.
 * 인증 게이트는 레이아웃이 아니라 `src/proxy.ts`가 담당한다.
 */
const AdminGroupLayout = ({ children }: Readonly<{ children: React.ReactNode }>) => {
  return <AdminLayout>{children}</AdminLayout>;
};

export default AdminGroupLayout;
