"use client";

// ============================================
// 1. Import
// ============================================
import { useState } from "react";

import {
  AdminCard,
  AdminTableCardRow,
  DetailCard,
  Divider,
  DropdownMenu,
  IconButton,
  type ListItem,
  TitleBar,
  type TitlesProps,
} from "@itandsy/design-system";

import { TEMP_CUSTOMER_NAME } from "@/shared/constants/app.constant";
import { ROUTES } from "@/shared/constants/routes.constant";
import { CommonDialog } from "@/shared/ui";

import MoreHorizontalIcon from "@/assets/icons/admin/more-horizontal.svg";

import type { StaffStatus } from "./staff.type";

// ============================================
// 2. 상수 (컴포넌트 외부)
// ============================================
/** 타이틀 ⌄ 메뉴 — 본사/협력사 목록 전환 */
const LIST_MENU = [
  { content: "본사 직원 목록", path: ROUTES.STAFF.HEAD_OFFICE },
  { content: "협력사 직원 목록", path: ROUTES.STAFF.PARTNER },
].map((item) => ({ ...item, onClick: () => console.info("목록 전환:", item.path) }));

/**
 * 타이틀 — '{고객사명} | 직원 관리 | 협력사 직원 목록 ⌄ | 상세' (Figma CF00301)
 *
 * TODO: 세 번째 칸은 직원 구분(본사/협력사)을 따라야 한다 — 상세 API 연결 시 결정 (connect-api)
 */
const TITLES: TitlesProps[] = [
  {
    count: 4,
    titlesProps: [
      { title: TEMP_CUSTOMER_NAME, button: false },
      { title: "직원 관리", button: false },
      { title: "협력사 직원 목록", menuList: LIST_MENU, currentPath: ROUTES.STAFF.PARTNER, menuListTitle: "직원 관리" },
      { title: "상세", button: false, divider: false },
    ],
  },
];

/** 상태 드롭다운 항목 */
const STATUS_ITEMS: ListItem[] = [
  { id: "approved", title: "승인" },
  { id: "rejected", title: "거부" },
];

/** 상태 점 색 — 승인 초록 / 거부 빨강 / 대기 회색 */
const STATUS_DOT_CLASS: Record<StaffStatus, string> = {
  approved: "bg-status-positive",
  rejected: "bg-status-negative",
  pending: "bg-label-assistive",
};

/** TODO: Figma 샘플 데이터 — 직원 상세 API 응답으로 교체 (connect-api) */
const SAMPLE_STAFF = {
  status: "approved" as StaffStatus,
  statusText: "승인",
  name: "홍길동",
  safetyArea: "안전관리 구역 안전관리 세부 장소",
  inspectionCount: 30,
  actionCount: 30,
};

/** 확인 다이얼로그 문구 (Figma) */
const DIALOG_COPY = {
  rejected: {
    heading: "이 회원을 거부 처리하시겠습니까?",
    description: "사용자의 모든 정보는 유지되지만 로그인을 할 수 없습니다.",
    mainButton: "비활성",
  },
  approved: {
    heading: "이 회원을 승인 처리하시겠습니까?",
    description: "사용자는 다시 로그인을 할 수 있습니다.",
    mainButton: "활성",
  },
} as const;

type DialogType = keyof typeof DIALOG_COPY;

// ============================================
// 3. 컴포넌트
// ============================================
/**
 * 상태 점 + 텍스트.
 *
 * @param props.status - 점 색을 결정하는 상태
 * @param props.text - 표시 문구
 */
const StatusText = ({ status, text }: { status: StaffStatus; text: string }) => (
  <span className="inline-flex items-center gap-1.5">
    <span aria-hidden className={`size-2 shrink-0 rounded-full ${STATUS_DOT_CLASS[status]}`} />
    {text}
  </span>
);

/**
 * StaffDetailView 컴포넌트의 Props 타입
 */
type StaffDetailViewProps = {
  /** 직원 식별자 (라우트 `/staff/[id]`) */
  staffId: string;
};

/**
 * 고객관리자 직원 상세 화면 (CF00301 — 본사·협력사 공용).
 *
 * 좌측 상세 카드(상태·이름·안전관리 구역)와 우측 점검/조치 현황 카드로 구성된다.
 * 상태 옆 더보기 버튼은 승인/거부 드롭다운을 열고, 항목을 고르면 확인 다이얼로그가 열린다.
 *
 * ## 사용 시 주의사항
 * - UI 단계라 다이얼로그 확인은 console.log 후 닫기만 한다. 데이터는 Figma 샘플값이다.
 *
 * @param props - {@link StaffDetailViewProps}
 * @example
 * ```tsx
 * <StaffDetailView staffId="1" />
 * ```
 * @see {@link StaffDetailViewProps}
 */
const StaffDetailView = ({ staffId }: StaffDetailViewProps) => {
  // ============================================
  // 4. Hooks
  // ============================================
  const [dialogType, setDialogType] = useState<DialogType | null>(null);
  const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false);

  // ============================================
  // 5. 핸들러 함수
  // ============================================
  const handleStatusSelect = (item: ListItem) => {
    console.info("상태 선택:", staffId, item.id);
    // 1. 드롭다운을 닫고 2. 선택한 상태의 확인 다이얼로그를 연다
    setIsStatusMenuOpen(false);
    setDialogType(item.id as DialogType);
  };

  const handleDialogAction = (buttonType: "main" | "subaction" | "alternative") => {
    console.info("다이얼로그 버튼:", dialogType, buttonType);
    setDialogType(null);
  };

  const dialogCopy = dialogType ? DIALOG_COPY[dialogType] : null;

  // ============================================
  // 7. 렌더링
  // ============================================
  return (
    <div className="flex flex-col gap-6">
      <TitleBar titlesProps={TITLES} actions={false} />

      <div className="flex flex-col gap-webResponsive-gutter-horizontal md:flex-row md:items-start">
        <DetailCard className="shrink-0">
          <div className="flex flex-col gap-5 px-webResponsive-content-horizon-margin py-webResponsive-content-vertical-margin">
            <div className="flex items-start justify-between gap-2">
              <AdminTableCardRow
                fullWidth
                label="상태"
                content
                contentElement={{ src: <StatusText status={SAMPLE_STAFF.status} text={SAMPLE_STAFF.statusText} /> }}
              />
              <DropdownMenu.Root open={isStatusMenuOpen} onOpenChange={setIsStatusMenuOpen}>
                <DropdownMenu.Trigger asChild>
                  <IconButton aria-label="상태 변경" size="medium">
                    <MoreHorizontalIcon aria-hidden />
                  </IconButton>
                </DropdownMenu.Trigger>
                <DropdownMenu.Content align="start">
                  <DropdownMenu.Body
                    items={STATUS_ITEMS}
                    onItemClick={handleStatusSelect}
                    renderItemTitle={(item) => <StatusText status={item.id as StaffStatus} text={item.title} />}
                  />
                </DropdownMenu.Content>
              </DropdownMenu.Root>
            </div>
            <AdminTableCardRow fullWidth label="이름" description={SAMPLE_STAFF.name} />
            <AdminTableCardRow fullWidth label="안전관리 구역" description={SAMPLE_STAFF.safetyArea} />
            <Divider />
          </div>
        </DetailCard>

        <div className="grid min-w-0 flex-1 grid-cols-1 gap-webResponsive-gutter-horizontal sm:grid-cols-2">
          <AdminCard
            fullWidth
            title="점검 현황"
            description
            button={false}
            contents={[{ mainText: SAMPLE_STAFF.inspectionCount, unit: " 건" }]}
          />
          <AdminCard
            fullWidth
            title="조치 현황"
            description
            button={false}
            contents={[{ mainText: SAMPLE_STAFF.actionCount, unit: " 건" }]}
          />
        </div>
      </div>

      <CommonDialog
        open={dialogCopy !== null}
        onOpenChange={(open) => !open && setDialogType(null)}
        heading={dialogCopy?.heading}
        description={dialogCopy?.description}
        subAction="취소"
        mainButton={dialogCopy?.mainButton}
        onActionClick={handleDialogAction}
      />
    </div>
  );
};

export default StaffDetailView;
