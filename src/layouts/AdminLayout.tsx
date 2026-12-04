"use client";

// ============================================
// 1. Import
// ============================================
import { type ReactNode } from "react";
import { usePathname } from "next/navigation";

import { AdminMenus, type AdminMenusItem, TopNavigation } from "@itandsy/design-system";

import { ROUTES } from "@/shared/constants";

import CompanyIcon from "@/assets/icons/company.svg";
import HomeIcon from "@/assets/icons/home.svg";
import PersonIcon from "@/assets/icons/person.svg";
import profileAvatar from "@/assets/images/admin/profile-avatar.png";

// ============================================
// 2. 상수 (컴포넌트 외부)
// ============================================

/** Figma `.FFFT/Admin Menus`의 메뉴 행 너비(사이드바 320px − 좌우 16px). DS 기본값은 250px. */
const SIDE_MENU_WIDTH = "288px";

// TODO: 로그인 사용자 정보 조회로 교체 (connect-api) — Figma 샘플 값
const SAMPLE_NICKNAME = "admin9999";

/**
 * 사이드 메뉴 구성 (Figma CE00101·CF00101 사이드바).
 *
 * 활성·펼침 상태는 AdminMenus가 `currentPath`와 각 항목의 `url`로 계산한다.
 * 클릭 시 내비게이션은 동작 단계에서 연결한다 — 지금은 로그만 남긴다.
 */
const MENU_ITEMS: AdminMenusItem[] = [
  {
    type: "menu",
    props: [
      {
        title: "메인",
        url: ROUTES.MAIN.HOME,
        leftIcon: <HomeIcon />,
        onClick: () => console.info("[AdminLayout] 메뉴 클릭: 메인"),
      },
      {
        title: "직원 관리",
        leftIcon: <PersonIcon />,
        onClick: () => console.info("[AdminLayout] 메뉴 클릭: 직원 관리"),
        onLeftIconButtonClick: () => console.info("[AdminLayout] 펼침 토글: 직원 관리"),
        subMenus: [
          {
            title: "본사 직원 목록",
            url: ROUTES.EMPLOYEES.HEADQUARTERS,
            onClick: () => console.info("[AdminLayout] 메뉴 클릭: 본사 직원 목록"),
          },
          {
            title: "협력사 직원 목록",
            url: ROUTES.EMPLOYEES.PARTNERS,
            onClick: () => console.info("[AdminLayout] 메뉴 클릭: 협력사 직원 목록"),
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
        // 하위 메뉴는 이번 범위(로그인·메인·직원 관리) 밖이라 비워 둔다.
        title: "사내협력사 관리",
        leftIcon: <CompanyIcon />,
        onClick: () => console.info("[AdminLayout] 메뉴 클릭: 사내협력사 관리"),
        onLeftIconButtonClick: () => console.info("[AdminLayout] 펼침 토글: 사내협력사 관리"),
      },
    ],
  },
];

/**
 * AdminLayout 컴포넌트의 Props 타입
 */
type AdminLayoutProps = {
  /** 사이드바 오른쪽 본문 영역에 렌더링할 페이지 */
  children: ReactNode;
};

// ============================================
// 3. 컴포넌트
// ============================================

/**
 * 관리자 앱 셸 — 사이드 메뉴(1200px 이상) 또는 상단 바(1200px 미만) + 본문
 *
 * 관리자 화면(메인·직원 관리 등)을 감싸는 레이아웃이다. 사이드바는 Figma `.FFFT/Admin Menus`
 * (빌드인 프로필 33px, 메뉴 너비 288px)를 DS `AdminMenus`로 구성하고, 현재 경로로 활성 메뉴를 표시한다.
 * 1200px 미만에서는 사이드바를 숨기고 DS `TopNavigation`(Figma `TTTF/Top Navigation` 자리)의
 * 햄버거로 같은 메뉴를 슬라이드 패널(`AdminMenus` `variant="modal"`)로 연다.
 *
 * ## 사용 시 주의사항
 * - 셸은 화면 높이로 고정하고, 본문 영역은 상단 바를 뺀 나머지 높이를 채운다. 본문의 DS 템플릿
 *   (`AdminMain`·`AdminTablePage`)은 기본이 `h-screen`이므로 페이지에서 `className="h-full"`을 넘겨야
 *   상단 바가 보이는 폭에서 화면 아래로 넘치지 않는다.
 * - `TopNavigation` 로고는 DS에 "PetPotion" 심볼로 고정돼 있다(로고 prop 없음).
 * - 메뉴 클릭·로그아웃은 아직 로그만 남긴다(UI 단계). 내비게이션·로그아웃 API는 동작/API 단계에서 연결한다.
 *
 * @param props - {@link AdminLayoutProps}
 * @example
 * ```tsx
 * // app/(admin)/layout.tsx
 * <AdminLayout>{children}</AdminLayout>
 * ```
 * @see {@link AdminLayoutProps}
 */
const AdminLayout = ({ children }: AdminLayoutProps) => {
  // ============================================
  // 4. Hooks
  // ============================================
  const pathname = usePathname();

  // ============================================
  // 5. 핸들러 함수
  // ============================================
  const handleLogoutClick = () => {
    // TODO: 로그아웃 (동작 단계)
    console.info("[AdminLayout] 로그아웃 클릭");
  };

  // ============================================
  // 7. 렌더링
  // ============================================
  return (
    <div className="flex h-screen w-full bg-background-normal-normal">
      {/* 1200px 이상: 좌측 사이드바 */}
      <AdminMenus
        isBuildIn
        sideMenuWidth={SIDE_MENU_WIDTH}
        nickName={SAMPLE_NICKNAME}
        image={profileAvatar.src}
        items={MENU_ITEMS}
        currentPath={pathname}
        onLogoutClick={handleLogoutClick}
        className="hidden shrink-0 lg:flex"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        {/* 1200px 미만: 상단 바 + 햄버거 메뉴 (DS가 1200px 이상에서 스스로 숨긴다) */}
        <TopNavigation
          renderMenu={({ close }) => (
            <AdminMenus
              variant="modal"
              isBuildIn
              sideMenuWidth={SIDE_MENU_WIDTH}
              nickName={SAMPLE_NICKNAME}
              image={profileAvatar.src}
              items={MENU_ITEMS}
              currentPath={pathname}
              onLogoutClick={handleLogoutClick}
              onCloseClick={close}
            />
          )}
        />
        <div className="min-h-0 flex-1">{children}</div>
      </div>
    </div>
  );
};

export default AdminLayout;
