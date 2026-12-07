"use client";

// ============================================
// 1. Import
// ============================================
import {
  AdminTableCard,
  AdminTableCellText,
  AdminTableIndicator,
  AdminTableScroll,
  Button,
  IconButton,
  Label,
  type PaginationMetaType,
  SubTitleBar,
  TitleBar,
  type TitlesProps,
} from "@itandsy/design-system";

import { TEMP_CUSTOMER_NAME } from "@/shared/constants/app.constant";
import { ROUTES } from "@/shared/constants/routes.constant";

import MoreHorizontalIcon from "@/assets/icons/admin/more-horizontal.svg";

import type { StaffListRow, StaffListType, StaffStatus } from "./staff.type";

// ============================================
// 2. 상수 (컴포넌트 외부)
// ============================================
/** 목록 구분별로 달라지는 값 — 타이틀, 첫 열 제목, 검색 placeholder(Figma) */
const LIST_CONFIG: Record<StaffListType, { title: string; companyColumn: string; searchPlaceholder: string }> = {
  headOffice: { title: "본사 직원 목록", companyColumn: "회사명", searchPlaceholder: "이름을 검색해주세요" },
  partner: {
    title: "협력사 직원 목록",
    companyColumn: "하청업체명",
    searchPlaceholder: "업체명 또는 이름을 입력해주세요",
  },
};

/** 타이틀 ⌄ 메뉴 — 본사/협력사 목록 전환 */
const LIST_MENU = [
  { content: "본사 직원 목록", path: ROUTES.STAFF.HEAD_OFFICE },
  { content: "협력사 직원 목록", path: ROUTES.STAFF.PARTNER },
].map((item) => ({ ...item, onClick: () => console.info("목록 전환:", item.path) }));

/** 개수 선택 — Figma에 보이는 '10개 씩'만 둔다 (나머지 옵션 미정) */
const COUNT_ITEMS = [{ id: "10", title: "10개 씩" }];

/** 필터 공통 props — 상태 선택은 디자인에 없어 끈다 */
const FILTER_PROPS = {
  state: false,
  countItems: COUNT_ITEMS,
  onSearchChange: (value: string) => console.info("검색어:", value),
  onSearchEnter: () => console.info("검색 실행"),
  onCountChange: (value: string) => console.info("개수 선택:", value),
  onConditionDetailClick: () => console.info("조건 상세 클릭"),
};

/** 테이블 열 폭 — Figma 1504px 기준 */
const COLUMN_WIDTHS = ["20%", "20%", "20%", "25%", "15%"] as const;

/** TODO: Figma 샘플 데이터 — 직원 목록 API 응답으로 교체 (connect-api) */
const SAMPLE_STATUSES: StaffStatus[] = [
  "pending",
  "pending",
  "rejected",
  "approved",
  "approved",
  "approved",
  "approved",
  "approved",
  "approved",
  "approved",
];

const SAMPLE_ROWS: StaffListRow[] = SAMPLE_STATUSES.map((status, index) => ({
  id: String(index + 1),
  companyName: "회사명 회사명 회사명",
  name: "홍길동",
  position: "안전관리자",
  status,
}));

/** TODO: Figma 샘플 값 — 목록 API 페이지 메타로 교체 (connect-api) */
const SAMPLE_META: PaginationMetaType = {
  hasNextPage: true,
  page: 1,
  take: 10,
  totalCount: 9999,
  totalPage: 1000,
};

// ============================================
// 3. 컴포넌트
// ============================================
/**
 * 상태 셀 — 대기는 거부/승인 버튼, 처리 후에는 상태 라벨.
 *
 * @param props.row - 표시할 행
 */
const StatusCell = ({ row }: { row: StaffListRow }) => {
  if (row.status === "rejected") return <Label size="small" color="neutral" text="거부" />;
  if (row.status === "approved") return <Label size="small" color="positive" text="승인" />;

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outlined"
        intent="assistive"
        size="small"
        className="rounded-admin"
        onClick={() => console.info("거부 클릭:", row.id)}
      >
        거부
      </Button>
      <Button
        variant="outlined"
        intent="primary"
        size="small"
        className="rounded-admin"
        onClick={() => console.info("승인 클릭:", row.id)}
      >
        승인
      </Button>
    </div>
  );
};

/**
 * StaffListView 컴포넌트의 Props 타입
 */
type StaffListViewProps = {
  /** 목록 구분 — 타이틀·첫 열 제목·검색 placeholder가 바뀐다 */
  listType: StaffListType;
};

/**
 * 고객관리자 직원 목록 화면 (본사 CF00101 / 협력사 CF00201 공용).
 *
 * 타이틀 바(⌄로 목록 전환), 검색·개수·조건 상세 필터, 직원 테이블, 페이지 인디케이터로 구성된다.
 * 600px 미만에서는 테이블 대신 DS 카드 목록을 보여 준다.
 *
 * ## 사용 시 주의사항
 * - UI 단계라 모든 클릭·입력은 console.info만 한다. 데이터는 Figma 샘플값이다.
 * - 검색 placeholder는 DS 필터가 고정 문구를 렌더해 Figma 문구(`searchPlaceholder`)가 아직 반영되지 않는다.
 *
 * @param props - {@link StaffListViewProps}
 * @example
 * ```tsx
 * <StaffListView listType="headOffice" />
 * ```
 * @see {@link StaffListViewProps}
 */
const StaffListView = ({ listType }: StaffListViewProps) => {
  // ============================================
  // 4. Hooks
  // ============================================
  const config = LIST_CONFIG[listType];
  const currentPath = listType === "headOffice" ? ROUTES.STAFF.HEAD_OFFICE : ROUTES.STAFF.PARTNER;

  const titles: TitlesProps[] = [
    {
      count: 3,
      titlesProps: [
        { title: TEMP_CUSTOMER_NAME, button: false },
        { title: "직원 관리", button: false },
        { title: config.title, divider: false, menuList: LIST_MENU, currentPath, menuListTitle: "직원 관리" },
      ],
    },
  ];

  const headers = [config.companyColumn, "이름", "직책", "상태", "상세정보"];

  // ============================================
  // 5. 핸들러 함수
  // ============================================
  const handleDetailClick = (id: string) => console.info("상세정보 클릭:", ROUTES.STAFF.DETAIL(id));

  // ============================================
  // 7. 렌더링
  // ============================================
  return (
    <div className="flex flex-col gap-6">
      <TitleBar titlesProps={titles} actions={false} />

      {/* DS Filter 크기는 prop이라 CSS 분기로 두 벌을 번갈아 보인다 (useMediaQuery 금지 규칙) */}
      <div className="flex justify-end sm:hidden">
        <SubTitleBar.Filter size="xsmall" {...FILTER_PROPS} />
      </div>
      <div className="hidden justify-end sm:flex">
        <SubTitleBar.Filter size="large" {...FILTER_PROPS} />
      </div>

      {/* sm(600px) 이상: 테이블 */}
      <div className="hidden flex-col gap-2 sm:flex">
        <AdminTableScroll
          tableMinWidth="var(--webResponsive-table-min-width)"
          header={
            <AdminTableScroll.HeaderRow>
              {headers.map((header, index) => (
                <AdminTableScroll.Cell key={header} header width={COLUMN_WIDTHS[index]}>
                  {header}
                </AdminTableScroll.Cell>
              ))}
            </AdminTableScroll.HeaderRow>
          }
          rows={SAMPLE_ROWS.map((row) => ({
            id: row.id,
            content: (
              <AdminTableScroll.Row>
                <AdminTableScroll.Cell width={COLUMN_WIDTHS[0]}>
                  <AdminTableCellText text={row.companyName} />
                </AdminTableScroll.Cell>
                <AdminTableScroll.Cell width={COLUMN_WIDTHS[1]}>
                  <AdminTableCellText text={row.name} />
                </AdminTableScroll.Cell>
                <AdminTableScroll.Cell width={COLUMN_WIDTHS[2]}>
                  <AdminTableCellText text={row.position} />
                </AdminTableScroll.Cell>
                <AdminTableScroll.Cell width={COLUMN_WIDTHS[3]}>
                  <StatusCell row={row} />
                </AdminTableScroll.Cell>
                <AdminTableScroll.Cell width={COLUMN_WIDTHS[4]}>
                  <IconButton aria-label="상세정보" size="medium" onClick={() => handleDetailClick(row.id)}>
                    <MoreHorizontalIcon aria-hidden />
                  </IconButton>
                </AdminTableScroll.Cell>
              </AdminTableScroll.Row>
            ),
          }))}
        />
      </div>

      {/* sm(600px) 미만: 카드 목록 */}
      <ul className="flex flex-col gap-3 sm:hidden">
        {SAMPLE_ROWS.map((row) => (
          <li key={row.id}>
            <AdminTableCard
              isFullWidth
              cardTitle={{
                fullWidth: true,
                number: row.id,
                iconButton: true,
                onButtonClick: () => handleDetailClick(row.id),
                ...(row.status === "approved" && { positiveLabelText: "승인" }),
                ...(row.status === "rejected" && { subLabelText: "거부" }),
              }}
              cardList={[
                { id: "company", label: config.companyColumn, description: row.companyName, fullWidth: true },
                { id: "name", label: "이름", description: row.name, fullWidth: true },
                { id: "position", label: "직책", description: row.position, fullWidth: true },
              ]}
              actionButton={row.status === "pending"}
              subButtonText="거부"
              mainButtonText="승인"
              onSubButtonClick={() => console.info("거부 클릭:", row.id)}
              onMainButtonClick={() => console.info("승인 클릭:", row.id)}
            />
          </li>
        ))}
      </ul>

      <AdminTableIndicator
        meta={SAMPLE_META}
        currentQsPage={SAMPLE_META.page}
        onQueryStringChange={(key, value) => console.info("페이지 이동:", key, value)}
      />
    </div>
  );
};

export default StaffListView;
