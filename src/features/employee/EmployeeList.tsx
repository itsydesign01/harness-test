"use client";

// ============================================
// 1. Import
// ============================================
import {
  AdminTableCellText,
  type AdminTableIndicatorProps,
  AdminTablePage,
  AdminTableScroll,
  type AdminTableScrollRow,
  Button,
  IconButton,
  Label,
  type SubTitleBarProps,
  type TitleBarProps,
} from "@itandsy/design-system";

import MoreHorizontalIcon from "@/assets/icons/more-horizontal.svg";

import type { Employee, EmployeeApprovalStatus, EmployeeListType } from "./employee.type";

// ============================================
// 2. 상수 (컴포넌트 외부)
// ============================================

/** 목록 종류별 차이 — 페이지 타이틀과 첫 컬럼 헤더 (Figma CF00101 / CF00201) */
const LIST_CONFIG: Record<EmployeeListType, { title: string; companyColumnTitle: string }> = {
  headquarters: { title: "본사 직원 목록", companyColumnTitle: "회사명" },
  partners: { title: "협력사 직원 목록", companyColumnTitle: "하청업체명" },
};

/** 컬럼 너비(px) — Figma `Admin Table/Cell` 값. 행은 justify-between으로 컬럼을 벌린다. */
const COLUMN_WIDTH = {
  company: 112,
  name: 40,
  position: 64,
  status: 142,
  detail: 56,
} as const;

/**
 * 셀 공통 클래스 — Figma 행은 구분선을 포함해 60px 높이 고정이다.
 * Figma는 구분선(1px)을 행 위에 겹쳐 그리지만 DS 행은 `border-b`로 1px을 더하므로 셀을 59px로 둔다.
 * DS 셀 기본 패딩(px-24 py-18)을 걷어내고, 고정 너비보다 긴 텍스트가 줄바꿈되지 않게 한다.
 */
const CELL_CLASS = "h-[59px] p-0 whitespace-nowrap";

/** 처리 완료 상태의 라벨 (승인 대기는 버튼으로 표시) */
const STATUS_LABEL: Record<
  Exclude<EmployeeApprovalStatus, "pending">,
  { text: string; color: "positive" | "neutral" }
> = {
  approved: { text: "승인", color: "positive" },
  rejected: { text: "거부", color: "neutral" },
};

/** Figma 샘플 행의 상태 순서 — 승인 대기 2 · 거부 1 · 승인 7 */
const SAMPLE_STATUSES: EmployeeApprovalStatus[] = [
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

// TODO: 직원 목록 조회로 교체 (connect-api) — Figma 샘플 값
const SAMPLE_EMPLOYEES: Employee[] = SAMPLE_STATUSES.map((status, index) => ({
  id: `sample-${index + 1}`,
  companyName: "회사명 회사명 회사명",
  name: "홍길동",
  position: "안전관리자",
  status,
}));

// TODO: 목록 응답의 페이지 메타로 교체 (connect-api) — "총 9,999건"(Figma)에 맞춘 샘플 값
const SAMPLE_META: AdminTableIndicatorProps["meta"] = {
  totalCount: 9999,
  totalPage: 1000,
  page: 1,
  take: 10,
  hasNextPage: true,
};

/** 개수 선택 — Figma에는 "10개 씩"만 보인다(나머지 옵션은 미정의). */
const COUNT_ITEMS: NonNullable<SubTitleBarProps["countItems"]> = [{ id: "10", title: "10개 씩" }];

/** 날짜 선택을 쓰지 않지만(`date: false`) SubTitleBar가 fromDt·toDt를 필수로 받는다. */
const UNUSED_DATE = new Date(0);

/**
 * 서브 타이틀 바 — 이름 검색 · 개수 선택 · 조건 상세 (Figma ⑥·⑦)
 *
 * 검색 placeholder는 DS가 "검색어를 입력해주세요"로 고정해 Figma 문구를 넣을 수 없다(DS 갭).
 */
const SUB_TITLE_BAR: SubTitleBarProps = {
  title: "",
  size: "large",
  date: false,
  filter: true,
  fromDt: UNUSED_DATE,
  toDt: UNUSED_DATE,
  onFromDateChange: () => undefined,
  onToDateChange: () => undefined,
  actions: false,
  state: false,
  search: true,
  count: true,
  conditionDetail: true,
  countItems: COUNT_ITEMS,
  selectedCount: "10",
  onSearchChange: (search) => console.info("[EmployeeList] 검색어 변경:", search),
  onSearchEnter: () => console.info("[EmployeeList] 검색 실행"),
  onCountChange: (count) => console.info("[EmployeeList] 개수 변경:", count),
  onConditionDetailClick: () => console.info("[EmployeeList] 조건 상세 클릭"),
};

/**
 * EmployeeList 컴포넌트의 Props 타입
 */
type EmployeeListProps = {
  /** 목록 종류 — 페이지 타이틀과 첫 컬럼 헤더가 달라진다 */
  listType: EmployeeListType;
  /** 타이틀 바 첫 항목에 표시할 소속(제휴단체) 이름 */
  organizationName: string;
};

// ============================================
// 3. 컴포넌트
// ============================================

/**
 * 직원 목록 (본사 CF00101 · 협력사 CF00201)
 *
 * DS `AdminTablePage` 템플릿에 타이틀 바("{소속} | 직원 관리 | {목록}"), 검색·개수·조건 상세 필터,
 * 직원 테이블(회사명·이름·직책·상태·상세정보), 페이지 indicator를 배치한다.
 * 두 목록은 타이틀과 첫 컬럼 헤더만 다르므로 `listType`으로 전환한다.
 *
 * ## 주요 기능
 * - 상태 컬럼: 승인 대기는 [거부]·[승인] 버튼, 처리 완료는 '승인'/'거부' 라벨
 * - 상세정보 컬럼: 더보기 아이콘 버튼
 *
 * ## 사용 시 주의사항
 * - UI 단계 구현이다. 행·건수는 Figma 샘플 값이고, 버튼·검색·페이지 이동은 로그만 남긴다.
 * - 모바일(xs) 카드 뷰(`tableCard`)는 Figma에 정의가 없어 넣지 않았다 — xs에서는 DS의 빈 상태가 보인다.
 *
 * @param props - {@link EmployeeListProps}
 * @example
 * ```tsx
 * <EmployeeList listType="headquarters" organizationName="빌드인" />
 * ```
 * @see {@link EmployeeListProps}
 */
const EmployeeList = ({ listType, organizationName }: EmployeeListProps) => {
  const { title, companyColumnTitle } = LIST_CONFIG[listType];

  // ============================================
  // 5. 핸들러 함수
  // ============================================
  const handleTitleMenuClick = () => {
    console.info("[EmployeeList] 타이틀 드롭다운 클릭:", title);
  };

  const handleRejectClick = (employee: Employee) => {
    console.info("[EmployeeList] 거부 클릭:", employee.id);
  };

  const handleApproveClick = (employee: Employee) => {
    console.info("[EmployeeList] 승인 클릭:", employee.id);
  };

  const handleDetailClick = (employee: Employee) => {
    console.info("[EmployeeList] 상세정보 클릭:", employee.id);
  };

  const handleQueryStringChange = (key: string, value: string | number | Date) => {
    console.info("[EmployeeList] 페이지 이동:", key, value);
  };

  // ============================================
  // 7. 렌더링
  // ============================================

  /**
   * 상태 셀 — 승인 대기는 액션 버튼, 처리 완료는 라벨
   * @param employee - 행 데이터
   */
  const renderStatus = (employee: Employee) => {
    if (employee.status === "pending") {
      return (
        <div className="flex items-center gap-2">
          <Button
            variant="outlined"
            intent="assistive"
            size="medium"
            className="rounded-admin"
            onClick={() => handleRejectClick(employee)}
          >
            거부
          </Button>
          <Button
            variant="outlined"
            intent="primary"
            size="medium"
            className="rounded-admin"
            onClick={() => handleApproveClick(employee)}
          >
            승인
          </Button>
        </div>
      );
    }

    const label = STATUS_LABEL[employee.status];
    return <Label size="medium" variant="filled" color={label.color} text={label.text} />;
  };

  const titleBar: TitleBarProps = {
    actions: false,
    titlesProps: [
      {
        count: 3,
        titlesProps: [
          { title: organizationName, button: false },
          { title: "직원 관리", button: false },
          { title, onClick: handleTitleMenuClick, divider: false },
        ],
      },
    ],
  };

  const header = (
    <AdminTableScroll.HeaderRow className="justify-between">
      <AdminTableScroll.Cell header align="center" width={COLUMN_WIDTH.company} className={CELL_CLASS}>
        {companyColumnTitle}
      </AdminTableScroll.Cell>
      <AdminTableScroll.Cell header align="center" width={COLUMN_WIDTH.name} className={CELL_CLASS}>
        이름
      </AdminTableScroll.Cell>
      <AdminTableScroll.Cell header align="center" width={COLUMN_WIDTH.position} className={CELL_CLASS}>
        직책
      </AdminTableScroll.Cell>
      <AdminTableScroll.Cell header align="center" width={COLUMN_WIDTH.status} className={CELL_CLASS}>
        상태
      </AdminTableScroll.Cell>
      <AdminTableScroll.Cell header align="center" width={COLUMN_WIDTH.detail} className={CELL_CLASS}>
        상세정보
      </AdminTableScroll.Cell>
    </AdminTableScroll.HeaderRow>
  );

  const rows: AdminTableScrollRow[] = SAMPLE_EMPLOYEES.map((employee) => ({
    id: employee.id,
    content: (
      <AdminTableScroll.Row className="justify-between">
        <AdminTableScroll.Cell align="center" width={COLUMN_WIDTH.company} className={CELL_CLASS}>
          <AdminTableCellText text={employee.companyName} size="small" ellipsis />
        </AdminTableScroll.Cell>
        <AdminTableScroll.Cell align="center" width={COLUMN_WIDTH.name} className={CELL_CLASS}>
          <AdminTableCellText text={employee.name} ellipsis />
        </AdminTableScroll.Cell>
        <AdminTableScroll.Cell align="center" width={COLUMN_WIDTH.position} className={CELL_CLASS}>
          <AdminTableCellText text={employee.position} ellipsis />
        </AdminTableScroll.Cell>
        <AdminTableScroll.Cell align="center" width={COLUMN_WIDTH.status} className={CELL_CLASS}>
          {renderStatus(employee)}
        </AdminTableScroll.Cell>
        <AdminTableScroll.Cell align="center" width={COLUMN_WIDTH.detail} className={CELL_CLASS}>
          <IconButton
            variant="normal"
            size="large"
            aria-label={`${employee.name} 상세정보`}
            onClick={() => handleDetailClick(employee)}
          >
            <MoreHorizontalIcon />
          </IconButton>
        </AdminTableScroll.Cell>
      </AdminTableScroll.Row>
    ),
  }));

  return (
    // h-full: AdminLayout 본문 영역(상단 바를 뺀 높이)을 채운다 — DS 기본 h-screen이면 상단 바만큼 넘친다.
    <AdminTablePage
      className="h-full"
      titleBar={titleBar}
      subTitleBar={SUB_TITLE_BAR}
      header={header}
      rows={rows}
      indicator={{ meta: SAMPLE_META, currentQsPage: SAMPLE_META.page, onQueryStringChange: handleQueryStringChange }}
    />
  );
};

export default EmployeeList;
