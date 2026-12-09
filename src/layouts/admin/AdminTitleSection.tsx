"use client";

// ============================================
// 1. Import
// ============================================
import { TitleBar, type TitlesProps, useMediaQuery } from "@itandsy/design-system";

/**
 * AdminTitleSection 컴포넌트의 Props 타입
 */
type AdminTitleSectionProps = {
  /**
   * DS `TitleBar`의 `titlesProps` — 경로형 타이틀(`빌드인 | 직원 관리 | ...`) 그룹 배열.
   * @example
   * ```tsx
   * [{ count: 2, titlesProps: [{ title: "빌드인", button: false, onClick }, { title: "메인", button: false, divider: false, onClick }] }]
   * ```
   */
  titles: TitlesProps[];
};

// ============================================
// 3. 컴포넌트
// ============================================

/**
 * 관리자 페이지 상단 타이틀 영역 — DS `TitleBar`를 페이지 여백 안에 배치한다.
 *
 * TitleBar 크기는 DS 관리자 페이지 템플릿(AdminTablePage)과 같은 규칙으로 고른다:
 * xs → `xsmall`, sm → `small`, 그 외 → `large`. 여백은 `webResponsive-*` 토큰이 화면 폭에 따라 바뀐다.
 *
 * @param props - {@link AdminTitleSectionProps}
 * @example
 * ```tsx
 * <AdminTitleSection titles={MAIN_TITLES} />
 * ```
 * @see {@link AdminTitleSectionProps}
 */
const AdminTitleSection = ({ titles }: AdminTitleSectionProps) => {
  // ============================================
  // 4. Hooks
  // ============================================
  const { isXs, isSm } = useMediaQuery();

  // ============================================
  // 7. 렌더링
  // ============================================
  return (
    <div className="flex w-full flex-col px-webResponsive-margin pt-webResponsive-top">
      <TitleBar size={isXs ? "xsmall" : isSm ? "small" : "large"} actions={false} titlesProps={titles} />
    </div>
  );
};

export default AdminTitleSection;
