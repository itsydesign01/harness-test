/**
 * Staff Feature - barrel export
 *
 * 고객관리자 직원 관리(목록·상세) 화면 UI. 승인/거부 같은 사용자 동작을 포함해 features에 둔다.
 */
export type { StaffListRow, StaffListType, StaffStatus } from "./staff.type";
export { default as StaffDetailView } from "./StaffDetailView";
export { default as StaffListView } from "./StaffListView";
