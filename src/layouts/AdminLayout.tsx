"use client";

// ============================================
// 1. Import
// ============================================
import { usePathname } from "next/navigation";

import { AdminMenus, type AdminMenusItem, TopNavigation } from "@itandsy/design-system";
import type { ReactNode } from "react";

import { ROUTES } from "@/shared/constants/routes.constant";

import CompanyIcon from "@/assets/icons/admin/company.svg";
import HomeIcon from "@/assets/icons/admin/home.svg";
import PersonIcon from "@/assets/icons/admin/person.svg";
import profileAvatar from "@/assets/images/admin/profile-avatar.png";

// ============================================
// 2. 상수 (컴포넌트 외부)
// ============================================
/** 디자인의 사이드 메뉴 폭 (Figma 320px — DS 기본값 250px) */
const SIDE_MENU_WIDTH = "320px";

/** TODO: 로그인한 관리자 닉네임 API 응답으로 교체 (connect-api) */
const TEMP_NICK_NAME = "admin9999";

/** 메뉴 아이콘 — Figma 아이콘은 20px, 색은 메뉴 상태(currentColor)를 따른다 */
const MENU_ICON_CLASS = "size-5";

/**
 * 고객관리자 메뉴 항목.
 *
 * UI 단계라 클릭은 console.info만 한다. 활성 표시는 DS가 `currentPath`와 `url`을 비교해 계산한다.
 */
const MENU_ITEMS: AdminMenusItem[] = [
  {
    type: "menu",
    props: [
      {
        title: "메인",
        leftIcon: <HomeIcon className={MENU_ICON_CLASS} aria-hidden />,
        url: ROUTES.MAIN.HOME,
        onClick: () => console.info("메뉴 클릭: 메인"),
      },
      {
        title: "직원 관리",
        leftIcon: <PersonIcon className={MENU_ICON_CLASS} aria-hidden />,
        state: true,
        onClick: () => console.info("메뉴 클릭: 직원 관리"),
        subMenus: [
          {
            title: "본사 직원 목록",
            url: ROUTES.STAFF.HEAD_OFFICE,
            onClick: () => console.info("메뉴 클릭: 본사 직원 목록"),
          },
          {
            title: "협력사 직원 목록",
            url: ROUTES.STAFF.PARTNER,
            onClick: () => console.info("메뉴 클릭: 협력사 직원 목록"),
          },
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
        leftIcon: <CompanyIcon className={MENU_ICON_CLASS} aria-hidden />,
        onClick: () => console.info("메뉴 클릭: 사내협력사 관리"),
      },
    ],
  },
];

const handleLogoutClick = () => console.info("로그아웃 클릭");

// ============================================
// 3. 컴포넌트
// ============================================
/**
 * AdminLayout 컴포넌트의 Props 타입
 */
type AdminLayoutProps = {
  /** 메뉴 오른쪽 콘텐츠 영역에 렌더할 페이지 */
  children: ReactNode;
};

/**
 * 고객관리자 앱 셸 — 좌측 메뉴 + 콘텐츠 영역.
 *
 * lg(1200px) 이상은 DS `AdminMenus` 사이드바(320px)를 고정하고, 그 미만은 DS `TopNavigation`
 * 햄버거가 같은 메뉴를 `AdminMenus variant="modal"` 슬라이드 패널로 연다
 * (DS가 문서화한 작은 화면 형태).
 *
 * ## 사용 시 주의사항
 * - 라우트 보호는 `src/proxy.ts`가 한다. 이 레이아웃은 표시만 담당한다.
 * - 메뉴·로그아웃 클릭은 UI 단계라 console.info만 한다.
 *
 * @param props - {@link AdminLayoutProps}
 * @example
 * ```tsx
 * <AdminLayout>
 *   <MainDashboard />
 * </AdminLayout>
 * ```
 * @see {@link AdminLayoutProps}
 */
const AdminLayout = ({ children }: AdminLayoutProps) => {
  // ============================================
  // 4. Hooks
  // ============================================
  const pathname = usePathname();

  // ============================================
  // 7. 렌더링
  // ============================================
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* lg 미만: 상단 바 + 햄버거 슬라이드 메뉴 */}
      <TopNavigation
        items={[]}
        onLogoutClick={handleLogoutClick}
        renderMenu={({ close }) => (
          <AdminMenus
            variant="modal"
            isBuildIn
            nickName={TEMP_NICK_NAME}
            image={profileAvatar.src}
            items={MENU_ITEMS}
            currentPath={pathname}
            onLogoutClick={handleLogoutClick}
            onCloseClick={close}
          />
        )}
      />

      {/* lg 이상: 고정 사이드바 */}
      <aside className="sticky top-0 hidden h-screen shrink-0 border-r border-line-normal-alternative lg:block">
        <AdminMenus
          variant="side"
          isBuildIn
          sideMenuWidth={SIDE_MENU_WIDTH}
          nickName={TEMP_NICK_NAME}
          image={profileAvatar.src}
          items={MENU_ITEMS}
          currentPath={pathname}
          onLogoutClick={handleLogoutClick}
        />
      </aside>

      <div className="min-w-0 flex-1 px-webResponsive-margin pt-webResponsive-top pb-webResponsive-bottom">
        {children}
      </div>
    </div>
  );
};

export default AdminLayout;
