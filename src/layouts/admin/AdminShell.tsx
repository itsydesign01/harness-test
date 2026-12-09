"use client";

// ============================================
// 1. Import
// ============================================
import { type ReactNode } from "react";
import { usePathname } from "next/navigation";

import { AdminMenus, type AdminMenusItem, Divider, TopNavigation } from "@itandsy/design-system";

import { ROUTES } from "@/shared/constants";

import CompanyIcon from "@/assets/icons/admin/company.svg";
import HomeIcon from "@/assets/icons/admin/home.svg";
import PersonIcon from "@/assets/icons/admin/person.svg";
import avatarCompany from "@/assets/images/admin/avatar-company.png";

// ============================================
// 2. 상수 (컴포넌트 외부)
// ============================================

/** 사이드바 상단 프로필 닉네임 — Figma 시안 값 */
// TODO: 로그인한 관리자 계정명으로 교체 (connect-api)
const NICK_NAME = "admin9999";

/** 직원 상세 경로 prefix — 목록 두 경로를 제외한 `/employees/*`가 상세다 */
const EMPLOYEES_PREFIX = "/employees/";

/** 클릭 핸들러 자리 — UI 단계라 로그만 남긴다 */
const logClick = (target: string) => () => console.info(`[AdminShell] ${target} 클릭`);

/** 사이드바 메뉴 — 피그마 `.FFFT/Admin Menus(v260622)` 구성 그대로 */
const MENU_ITEMS: AdminMenusItem[] = [
  {
    type: "menu",
    props: [
      {
        title: "메인",
        leftIcon: <HomeIcon aria-hidden="true" />,
        url: ROUTES.MAIN.HOME,
        onClick: logClick("메인"),
      },
    ],
  },
  {
    type: "menu",
    props: [
      {
        title: "직원 관리",
        leftIcon: <PersonIcon aria-hidden="true" />,
        onLeftIconButtonClick: logClick("직원 관리 펼침"),
        subMenus: [
          { title: "본사 직원 목록", url: ROUTES.EMPLOYEES.HEADQUARTERS, onClick: logClick("본사 직원 목록") },
          { title: "협력사 직원 목록", url: ROUTES.EMPLOYEES.PARTNERS, onClick: logClick("협력사 직원 목록") },
        ],
      },
    ],
  },
  { type: "divider" },
  {
    type: "menu",
    props: [
      {
        title: "사내협력사 관리",
        leftIcon: <CompanyIcon aria-hidden="true" />,
        onLeftIconButtonClick: logClick("사내협력사 관리 펼침"),
        // 사내협력사 목록 화면은 이번 범위 밖이라 경로가 없다
        subMenus: [{ title: "사내협력사 목록", onClick: logClick("사내협력사 목록") }],
      },
    ],
  },
];

/**
 * 메뉴 활성화에 쓸 경로를 구한다.
 *
 * 직원 상세(`/employees/[employeeId]`)는 목록 경로 아래가 아니라서 그대로 두면 어떤 메뉴도 켜지지 않는다.
 * 피그마 상세 시안(CF00301)이 협력사 직원 목록을 활성으로 그리므로 그 경로로 맞춘다.
 *
 * @param pathname - 현재 URL 경로
 * @returns AdminMenus `currentPath`로 넘길 경로
 */
// TODO: 상세 대상 직원의 소속(본사/협력사)에 따라 HEADQUARTERS/PARTNERS를 고른다 (connect-api)
const getMenuPath = (pathname: string) => {
  const isEmployeeList = pathname === ROUTES.EMPLOYEES.HEADQUARTERS || pathname === ROUTES.EMPLOYEES.PARTNERS;
  if (pathname.startsWith(EMPLOYEES_PREFIX) && !isEmployeeList) return ROUTES.EMPLOYEES.PARTNERS;
  return pathname;
};

/**
 * AdminShell 컴포넌트의 Props 타입
 */
type AdminShellProps = {
  /** 셸 오른쪽 본문 영역에 그릴 페이지 */
  children: ReactNode;
};

// ============================================
// 3. 컴포넌트
// ============================================

/**
 * 관리자 화면 공통 셸 — 좌측 사이드 메뉴 + 본문.
 *
 * lg(1200px) 이상에서는 DS `AdminMenus`(side)를 왼쪽에 고정하고,
 * 그 미만에서는 DS `TopNavigation`의 햄버거로 `AdminMenus`(modal) 슬라이드 패널을 연다
 * (TopNavigation은 lg 이상에서 스스로 숨는다).
 *
 * ## 사용 시 주의사항
 * - 메뉴 클릭·로그아웃은 UI 단계라 로그만 남긴다. 이동은 `/build-screen` 동작 단계에서 붙인다.
 * - 활성 메뉴는 URL로 정해진다(`currentPath`).
 *
 * @param props - {@link AdminShellProps}
 * @example
 * ```tsx
 * <AdminShell>
 *   <MainView />
 * </AdminShell>
 * ```
 * @see {@link AdminShellProps}
 */
const AdminShell = ({ children }: AdminShellProps) => {
  // ============================================
  // 4. Hooks
  // ============================================
  const pathname = usePathname();
  const menuPath = getMenuPath(pathname);

  // ============================================
  // 5. 핸들러 함수
  // ============================================
  const handleLogoutClick = logClick("로그아웃");

  // ============================================
  // 7. 렌더링
  // ============================================
  return (
    <div className="flex min-h-screen w-full bg-background-normal-normal">
      <aside className="sticky top-0 hidden h-screen shrink-0 lg:block">
        <AdminMenus
          isBuildIn
          nickName={NICK_NAME}
          image={avatarCompany.src}
          items={MENU_ITEMS}
          currentPath={menuPath}
          sideMenuWidth="100%"
          onLogoutClick={handleLogoutClick}
        />
        {/* 피그마: 사이드바 오른쪽 끝(x=319) 전체 높이 1px 구분선 */}
        <Divider vertical height="h-full" className="absolute top-0 right-0" />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <TopNavigation
          renderMenu={({ close }) => (
            <AdminMenus
              variant="modal"
              isBuildIn
              items={MENU_ITEMS}
              currentPath={menuPath}
              sideMenuWidth="100%"
              onCloseClick={close}
              onLogoutClick={handleLogoutClick}
            />
          )}
        />
        <main className="flex min-w-0 flex-1 flex-col">{children}</main>
      </div>
    </div>
  );
};

export default AdminShell;
