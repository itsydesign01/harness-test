"use client";

// ============================================
// 1. Import
// ============================================
import {
  AdminTableCellText,
  AdminTableIndicator,
  AdminTableScroll,
  type AdminTableScrollRow,
  Button,
  type FilterConditionDetailConfig,
  IconButton,
  Label,
  type PaginationMetaType,
  type SelectListItem,
  SubTitleBar,
  type TitlesProps,
  useMediaQuery,
} from "@itandsy/design-system";

import { AdminTitleSection } from "@/layouts/admin";

import MoreHorizontalIcon from "@/assets/icons/admin/more-horizontal.svg";

// ============================================
// 2. 상수 (컴포넌트 외부)
// ============================================

/** 클릭 핸들러 자리 — UI 단계라 로그만 남긴다 */
const logClick = (target: string) => () => console.info(`[EmployeeListView] ${target} 클릭`);

/** 개수 선택 — 피그마에 보이는 `10개 씩` 하나만 둔다 (Step 2 Q8) */
const COUNT_ITEMS: SelectListItem[] = [{ id: "10", title: "10개 씩" }];

/**
 * 조건 상세 — 디스크립션 "엑셀 제외 드롭다운 반영(CG00102 1번 참고)".
 * DS 조건상세 패널에서 엑셀 다운로드 줄과 그 아래 구분선만 끈다.
 */
const CONDITION_DETAIL_CONFIG: FilterConditionDetailConfig = { showExcelDownload: false, showDivider: false };

/** SubTitleBar 필수 prop(fromDt/toDt) 자리 — 날짜 선택(`date`)을 끄므로 화면에 쓰이지 않는다 */
const UNUSED_DATE = new Date(0);

/**
 * 표 최소 너비 — sm 이상은 DS 표 토큰(sm·md 1200px / lg 1504px)을 그대로 쓴다.
 * xs는 토큰이 0px이라 상태 열의 버튼 2개(거부·승인)가 열 폭을 넘겨 행마다 열이 어긋나고 글자가 한 자씩 줄바꿈된다.
 * 그래서 xs에도 sm·md 토큰 값(1200px)을 하한으로 두어 표 안에서 가로 스크롤되게 한다 (Step 2 Q7: 모든 폭에서 표 유지).
 */
const TABLE_MIN_WIDTH = "max(var(--webResponsive-table-min-width), 1200px)";

/** 표 행 높이 — 피그마 Admin Table/Cell h-60 (버튼·라벨 셀도 같은 높이) */
const BODY_CELL_CLASS = "h-[60px] py-0";

/** 직원 가입 승인 상태 */
type EmployeeStatus = "pending" | "rejected" | "approved";

/**
 * 직원 목록 한 행의 표시 데이터
 */
type EmployeeRow = {
  /** 행 식별자 */
  id: string;
  /** 회사명(본사) 또는 하청업체명(협력사) */
  companyName: string;
  /** 이름 */
  name: string;
  /** 직책 */
  position: string;
  /** 가입 승인 상태 */
  status: EmployeeStatus;
};

/**
 * 시안 행 — 피그마 표 10행(승인 대기 2 · 거부 1 · 승인 7)과 같은 값.
 */
// TODO: 직원 목록 조회 API 응답으로 교체 (connect-api)
const SAMPLE_ROWS: EmployeeRow[] = Array.from({ length: 10 }, (_, index) => ({
  id: String(index + 1),
  companyName: "회사명 회사명 회사명",
  name: "홍길동",
  position: "안전관리자",
  status: index < 2 ? "pending" : index === 2 ? "rejected" : "approved",
}));

/** 페이지 표시기 — 피그마 시안 값(총 9,999건 · 99,999,999 / 99,999,999) */
// TODO: 목록 응답의 페이지 메타로 교체 (connect-api)
const SAMPLE_META: PaginationMetaType = {
  hasNextPage: false,
  page: 99999999,
  take: 10,
  totalCount: 9999,
  totalPage: 99999999,
};

/**
 * 타이틀 그룹을 만든다 — `{rootTitle} | 직원 관리 | {listTitle} ▾`.
 *
 * @param rootTitle - 첫 항목
 * @param listTitle - 마지막 항목(드롭다운 트리거 포함)
 * @returns DS TitleBar `titlesProps`
 */
const buildTitles = (rootTitle: string, listTitle: string): TitlesProps[] => [
  {
    count: 3,
    titlesProps: [
      { title: rootTitle, button: false },
      { title: "직원 관리", button: false },
      { title: listTitle, divider: false, onClick: logClick(`${listTitle} 드롭다운`) },
    ],
  },
];

/**
 * 상태 셀 — 승인 대기는 [거부]/[승인] 버튼, 결과가 나면 라벨.
 *
 * @param status - 가입 승인 상태
 * @param rowId - 로그에 남길 행 식별자
 * @returns 상태 셀 내용
 */
const renderStatus = (status: EmployeeStatus, rowId: string) => {
  if (status === "rejected") return <Label variant="filled" color="neutral" text="거부" />;
  if (status === "approved") return <Label variant="filled" color="positive" text="승인" />;
  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outlined"
        intent="assistive"
        size="medium"
        className="rounded-admin"
        onClick={logClick(`${rowId}행 거부`)}
      >
        거부
      </Button>
      <Button
        variant="outlined"
        intent="primary"
        size="medium"
        className="rounded-admin"
        onClick={logClick(`${rowId}행 승인`)}
      >
        승인
      </Button>
    </div>
  );
};

/** 표 데이터 행 — 시안 행을 DS 표 행으로 그린다 */
const TABLE_ROWS: AdminTableScrollRow[] = SAMPLE_ROWS.map((row) => ({
  id: row.id,
  content: (
    <AdminTableScroll.Row>
      <AdminTableScroll.Cell className={BODY_CELL_CLASS}>
        <AdminTableCellText text={row.companyName} />
      </AdminTableScroll.Cell>
      <AdminTableScroll.Cell className={BODY_CELL_CLASS}>{row.name}</AdminTableScroll.Cell>
      <AdminTableScroll.Cell className={BODY_CELL_CLASS}>{row.position}</AdminTableScroll.Cell>
      <AdminTableScroll.Cell className={BODY_CELL_CLASS}>{renderStatus(row.status, row.id)}</AdminTableScroll.Cell>
      <AdminTableScroll.Cell className={BODY_CELL_CLASS}>
        <IconButton aria-label="상세정보" onClick={logClick(`${row.id}행 상세정보`)}>
          <MoreHorizontalIcon aria-hidden="true" />
        </IconButton>
      </AdminTableScroll.Cell>
    </AdminTableScroll.Row>
  ),
}));

/**
 * EmployeeListView 컴포넌트의 Props 타입
 */
type EmployeeListViewProps = {
  /** 타이틀 첫 항목 — 본사 목록 `빌드인`, 협력사 목록 `제휴단체명` (프레임 그대로, Step 2 Q3) */
  rootTitle: string;
  /** 타이틀 마지막 항목(드롭다운 트리거 포함) — `본사 직원 목록` / `협력사 직원 목록` */
  listTitle: string;
  /** 첫 열 헤더 — 본사 목록 `회사명`, 협력사 목록 `하청업체명` */
  companyColumnLabel: string;
};

// ============================================
// 3. 컴포넌트
// ============================================

/**
 * 직원 목록 화면(본사 CF00101 / 협력사 CF00201) 공통 UI.
 *
 * 두 시안은 타이틀 첫 항목·목록명·첫 열 헤더만 다르고 구성이 같아 props로 갈라 쓴다.
 * DS 관리자 목록 구성(TitleBar → SubTitleBar → AdminTableScroll → AdminTableIndicator)을 그대로 조립하고,
 * 크기는 DS 템플릿(AdminTablePage)과 같은 규칙으로 고른다.
 *
 * ## 사용 시 주의사항
 * - 검색 플레이스홀더는 DS Filter가 `검색어를 입력해주세요`로 고정이다(바꾸는 prop 없음 — DS 갭, Step 2 Q4).
 * - 거부·승인·상세정보 등 모든 클릭은 UI 단계라 로그만 남긴다.
 *
 * @param props - {@link EmployeeListViewProps}
 * @example
 * ```tsx
 * <EmployeeListView rootTitle="빌드인" listTitle="본사 직원 목록" companyColumnLabel="회사명" />
 * ```
 * @see {@link EmployeeListViewProps}
 */
const EmployeeListView = ({ rootTitle, listTitle, companyColumnLabel }: EmployeeListViewProps) => {
  // ============================================
  // 4. Hooks
  // ============================================
  const { isXs, isLg } = useMediaQuery();

  // ============================================
  // 7. 렌더링
  // ============================================
  return (
    <>
      <AdminTitleSection titles={buildTitles(rootTitle, listTitle)} />
      <section className="flex w-full flex-col px-webResponsive-margin pt-webResponsive-gutter-vertical pb-webResponsive-bottom">
        <SubTitleBar
          title=""
          size={isXs ? "xsmall" : isLg ? "large" : "small"}
          date={false}
          fromDt={UNUSED_DATE}
          toDt={UNUSED_DATE}
          onFromDateChange={logClick("시작일")}
          onToDateChange={logClick("종료일")}
          filter
          state={false}
          actions={false}
          countItems={COUNT_ITEMS}
          conditionDetailConfig={CONDITION_DETAIL_CONFIG}
          onSearchChange={(search) => console.info("[EmployeeListView] 이름 검색 입력", search)}
          onSearchEnter={logClick("이름 검색 엔터")}
          onCountChange={(count) => console.info("[EmployeeListView] 개수 선택", count)}
          onApplyConditions={(payload) => console.info("[EmployeeListView] 선택 조건 적용", payload)}
        />
        {/* 필터와 표 사이 12px는 SubTitleBar(피그마 Sub Bar 높이 60 = 필드 48 + 하단 12)가 갖고 있다 */}
        <AdminTableScroll
          tableMinWidth={TABLE_MIN_WIDTH}
          header={
            <AdminTableScroll.HeaderRow>
              <AdminTableScroll.Cell header>{companyColumnLabel}</AdminTableScroll.Cell>
              <AdminTableScroll.Cell header>이름</AdminTableScroll.Cell>
              <AdminTableScroll.Cell header>직책</AdminTableScroll.Cell>
              <AdminTableScroll.Cell header>상태</AdminTableScroll.Cell>
              <AdminTableScroll.Cell header>상세정보</AdminTableScroll.Cell>
            </AdminTableScroll.HeaderRow>
          }
          rows={TABLE_ROWS}
        />
        {/* 표 아래 12px 간격·오른쪽 정렬·xs 숨김(피그마 FTTT/Indicator)은 DS 인디케이터가 직접 처리한다 */}
        <AdminTableIndicator
          meta={SAMPLE_META}
          currentQsPage={SAMPLE_META.page}
          onQueryStringChange={(key, value) => console.info("[EmployeeListView] 페이지 이동", key, value)}
        />
      </section>
    </>
  );
};

export default EmployeeListView;
