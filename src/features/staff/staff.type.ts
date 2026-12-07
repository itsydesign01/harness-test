/**
 * 직원 가입 상태.
 *
 * - `pending` — 승인 대기 (목록에서 거부/승인 버튼 노출)
 * - `approved` — 승인
 * - `rejected` — 거부
 */
export type StaffStatus = "pending" | "approved" | "rejected";

/**
 * 직원 목록 구분 — 본사(CF00101) / 협력사(CF00201).
 */
export type StaffListType = "headOffice" | "partner";

/**
 * 직원 목록 한 행에 표시할 값.
 *
 * TODO: 직원 목록 API 응답 타입으로 교체 (connect-api)
 */
export type StaffListRow = {
  /** 직원 식별자 — 상세 라우트 파라미터 */
  id: string;
  /** 회사명(본사) 또는 하청업체명(협력사) */
  companyName: string;
  /** 이름 */
  name: string;
  /** 직책 */
  position: string;
  /** 가입 상태 */
  status: StaffStatus;
};
