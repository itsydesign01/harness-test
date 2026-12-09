"use client";

// ============================================
// 1. Import
// ============================================
import { useState } from "react";

import {
  AdminCard,
  type AdminCardContentProps,
  AdminTableCardRow,
  DetailCard,
  Divider,
  DropdownMenu,
  IconButton,
  type ListItem,
  type TitlesProps,
} from "@itandsy/design-system";

import { CommonDialog } from "@/shared/ui";

import { AdminTitleSection } from "@/layouts/admin";

import DotIcon from "@/assets/icons/admin/dot.svg";
import Dot20Icon from "@/assets/icons/admin/dot-20.svg";
import MoreHorizontalIcon from "@/assets/icons/admin/more-horizontal.svg";

// ============================================
// 2. 상수 (컴포넌트 외부)
// ============================================

/** 클릭 핸들러 자리 — UI 단계라 로그만 남긴다 */
const logClick = (target: string) => () => console.info(`[EmployeeDetailView] ${target} 클릭`);

/** 타이틀 — 피그마 `제휴단체명 | 직원 관리 | 협력사 직원 목록 ▾ | 상세` */
const TITLES: TitlesProps[] = [
  {
    count: 4,
    titlesProps: [
      { title: "제휴단체명", button: false },
      { title: "직원 관리", button: false },
      { title: "협력사 직원 목록", onClick: logClick("협력사 직원 목록 드롭다운") },
      { title: "상세", button: false, divider: false },
    ],
  },
];

/** 상태 드롭다운에서 고를 수 있는 값 */
type StatusAction = "approve" | "reject";

/** 상태 드롭다운 — 피그마 Dropdown Menu(2005:99664) `승인` / `거부` */
const STATUS_ITEMS: ListItem[] = [
  { id: "approve", title: "승인" },
  { id: "reject", title: "거부" },
];

/** 드롭다운 항목 앞 점 색 — 승인 positive, 거부 negative */
const STATUS_DOT_CLASS: Record<string, string> = {
  approve: "text-status-positive",
  reject: "text-status-negative",
};

/**
 * 상태 변경 확인 다이얼로그 문구 — 피그마 Dialog 2005:99662(거부) / 2005:99663(승인)
 */
const STATUS_DIALOGS: Record<StatusAction, { heading: string; description: string; mainButton: string }> = {
  reject: {
    heading: "이 회원을 거부 처리하시겠습니까?",
    description: "사용자의 모든 정보는 유지되지만 로그인을 할 수 없습니다.",
    mainButton: "비활성",
  },
  approve: {
    heading: "이 회원을 승인 처리하시겠습니까?",
    description: "사용자는 다시 로그인을 할 수 있습니다.",
    mainButton: "활성",
  },
};

/** 다이얼로그 보조 버튼 */
const DIALOG_SUB_ACTION = "취소";

/**
 * 상세 정보 — 피그마 Detail/공통(2005:98431) 시안 값.
 */
// TODO: 직원 상세 조회 API 응답으로 교체 (connect-api)
const SAMPLE_DETAIL = {
  statusText: "승인",
  name: "홍길동",
  safetyArea: "안전관리 구역 안전관리 세부 장소",
};

/**
 * 상태 행 값 — 피그마 `Content Row/Description`(점 아이콘 + 텍스트 한 줄).
 *
 * DS `AdminTableCardRow`는 content 슬롯과 description을 반씩 나눠 그려 점과 텍스트가 벌어지므로,
 * description 없이 content 슬롯 하나에 점과 텍스트를 함께 넣는다. 텍스트 타이포는 description과 같은 토큰이다.
 */
const STATUS_CONTENT = {
  src: (
    <>
      <Dot20Icon aria-hidden="true" className="shrink-0 text-status-positive" />
      <span className="text-body2-reading-regular text-label-normal">{SAMPLE_DETAIL.statusText}</span>
    </>
  ),
};

/** 점검·조치 현황 카드 — 피그마 SLLL(2005:98433) 시안 값 `30 건` */
// TODO: 직원 상세 조회 API 응답으로 교체 (connect-api)
const SUMMARY_CARDS: { title: string; contents: AdminCardContentProps[] }[] = [
  { title: "점검 현황", contents: [{ mainText: "30 건" }] },
  { title: "조치 현황", contents: [{ mainText: "30 건" }] },
];

/**
 * 드롭다운 항목 텍스트 — 상태 색 점 + 라벨.
 *
 * @param item - 드롭다운 항목
 * @returns 항목 행 내용
 */
const renderStatusItem = (item: ListItem) => (
  <span className="flex items-center gap-1.5">
    <DotIcon aria-hidden="true" className={STATUS_DOT_CLASS[item.id]} />
    {item.title}
  </span>
);

// ============================================
// 3. 컴포넌트
// ============================================

/**
 * 직원 상세 화면(CF00301) — 상세 카드 + 점검/조치 현황 카드 + 상태 변경 다이얼로그.
 *
 * 상세 카드는 DS `DetailCard`(sm 이상 440×720 고정, xs 가로 100%)에 넣고,
 * 현황 카드는 피그마의 최소 552px 묶음 대신 그리드(xs 1열 / sm 이상 2열)로 배치한다(Step 2 Q6).
 *
 * ## 사용 시 주의사항
 * - 상태 ⋯ 버튼 → 드롭다운 → 항목 선택 시 확인 다이얼로그가 열리는 데까지만 UI로 이어 두었다.
 *   다이얼로그 버튼은 닫기만 하고 상태 변경은 하지 않는다(동작 단계에서 구현).
 *
 * @example
 * ```tsx
 * <EmployeeDetailView />
 * ```
 */
const EmployeeDetailView = () => {
  // ============================================
  // 4. Hooks
  // ============================================
  const [menuOpen, setMenuOpen] = useState(false);
  const [dialogAction, setDialogAction] = useState<StatusAction | null>(null);

  // ============================================
  // 5. 핸들러 함수
  // ============================================

  /**
   * 드롭다운 항목 선택 — 드롭다운을 닫고 해당 확인 다이얼로그를 연다.
   *
   * @param item - 선택한 항목(`approve` | `reject`)
   */
  const handleStatusSelect = (item: ListItem) => {
    setMenuOpen(false);
    setDialogAction(item.id as StatusAction);
  };

  /**
   * 다이얼로그 버튼 — UI 단계라 로그만 남기고 닫는다.
   *
   * @param buttonType - 누른 버튼(`main` | `subaction` | `alternative`)
   */
  const handleDialogAction = (buttonType: string) => {
    console.info("[EmployeeDetailView] 다이얼로그 버튼 클릭", dialogAction, buttonType);
    setDialogAction(null);
  };

  /**
   * 다이얼로그 열림 변경(X·바깥 클릭·ESC).
   *
   * @param open - 다음 열림 상태
   */
  const handleDialogOpenChange = (open: boolean) => {
    if (!open) setDialogAction(null);
  };

  // ============================================
  // 7. 렌더링
  // ============================================
  return (
    <>
      <AdminTitleSection titles={TITLES} />
      {/* DS DetailCard가 크기를 스스로 정한다: xs는 전체 폭·내용 높이, sm 이상은 440×720 고정(피그마 Detail 시안).
          현황 카드 묶음은 최소 552px(--size-sm-min-width)를 확보할 수 있을 때만 상세 카드 옆에 놓이고, 아니면 아래로 줄바꿈된다. */}
      <section className="flex flex-col gap-y-webResponsive-gutter-vertical px-webResponsive-margin pt-webResponsive-gutter-vertical pb-webResponsive-bottom sm:flex-row sm:flex-wrap sm:items-start sm:gap-x-webResponsive-gutter-horizontal">
        <DetailCard className="shrink-0">
          <div className="flex flex-col gap-3 px-webResponsive-content-horizon-margin py-webResponsive-content-vertical-margin">
            <div className="flex items-start gap-3">
              <AdminTableCardRow
                fullWidth
                className="min-w-0 flex-1"
                label="상태"
                content
                contentElement={STATUS_CONTENT}
              />
              <div className="flex h-12 w-6 shrink-0 items-center justify-end">
                <DropdownMenu.Root open={menuOpen} onOpenChange={setMenuOpen}>
                  {/* DS 드롭다운은 앵커 왼쪽 끝에서 펼쳐진다. 앵커를 패널 폭(100px)으로 잡아 ⋯ 버튼 오른쪽 끝에 맞추면
                        패널이 왼쪽으로 펼쳐져 상세 카드(내부 스크롤 영역)에 잘리지 않는다. */}
                  <div className="popover-inflow inline-flex w-[100px] shrink-0 justify-end">
                    <DropdownMenu.Trigger asChild>
                      <IconButton aria-label="상태 변경">
                        <MoreHorizontalIcon aria-hidden="true" />
                      </IconButton>
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Content size="small" width="100px">
                      <DropdownMenu.Body
                        size="small"
                        items={STATUS_ITEMS}
                        renderItemTitle={renderStatusItem}
                        onItemClick={handleStatusSelect}
                      />
                    </DropdownMenu.Content>
                  </div>
                </DropdownMenu.Root>
              </div>
            </div>
            <AdminTableCardRow fullWidth label="이름" description={SAMPLE_DETAIL.name} />
            <AdminTableCardRow fullWidth label="안전관리 구역" description={SAMPLE_DETAIL.safetyArea} />
            <div className="flex h-6 flex-col justify-center">
              <Divider />
            </div>
          </div>
        </DetailCard>
        <div className="grid min-w-0 grid-cols-1 gap-webResponsive-gutter-horizontal sm:flex-[1_1_var(--size-sm-min-width)] sm:grid-cols-2">
          {SUMMARY_CARDS.map((card) => (
            <AdminCard
              key={card.title}
              fullWidth
              description
              button={false}
              title={card.title}
              contents={card.contents}
            />
          ))}
        </div>
      </section>
      {(Object.keys(STATUS_DIALOGS) as StatusAction[]).map((action) => (
        <CommonDialog
          key={action}
          open={dialogAction === action}
          onOpenChange={handleDialogOpenChange}
          onActionClick={handleDialogAction}
          heading={STATUS_DIALOGS[action].heading}
          description={STATUS_DIALOGS[action].description}
          mainButton={STATUS_DIALOGS[action].mainButton}
          subAction={DIALOG_SUB_ACTION}
        />
      ))}
    </>
  );
};

export default EmployeeDetailView;
