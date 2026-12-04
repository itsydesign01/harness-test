/**
 * Employee Feature - barrel export
 *
 * 직원 관리(본사·협력사 직원 목록과 가입 승인/거부) 화면 단위 기능.
 *
 * @example
 * import { EmployeeList } from "@/features/employee";
 */

export type { Employee, EmployeeApprovalStatus, EmployeeListType } from "./employee.type";
export { default as EmployeeList } from "./EmployeeList";
