/**
 * 직원 가입 승인 상태 (Figma CF00101·CF00201 ④ 상태)
 *
 * - `pending` — 승인 대기: [거부]·[승인] 버튼 노출
 * - `approved` — 승인 완료: '승인' 라벨 노출
 * - `rejected` — 거부: '거부' 라벨 노출
 */
export type EmployeeApprovalStatus = "pending" | "approved" | "rejected";

/**
 * 직원 목록의 한 행 (Figma ①~④ 컬럼)
 *
 * UI 단계에서 샘플 행을 그리기 위한 화면 모델이다. API 연결 시 응답 스펙에 맞춰 조정한다.
 */
export type Employee = {
  /** 행 식별자 */
  id: string;
  /** ① 회사명(본사) / 하청업체명(협력사) */
  companyName: string;
  /** ② 이름 */
  name: string;
  /** ③ 직책 */
  position: string;
  /** ④ 가입 승인 상태 */
  status: EmployeeApprovalStatus;
};

/** 직원 목록 종류 — 본사 직원 목록(CF00101) / 협력사 직원 목록(CF00201) */
export type EmployeeListType = "headquarters" | "partners";
