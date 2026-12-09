import type { Metadata } from "next";

import { env } from "@/shared/config";
import { ROUTES } from "@/shared/constants";

import EmployeeDetailView from "@/app/(admin)/employees/[employeeId]/_components/EmployeeDetailView";

/**
 * 직원 상세 페이지 Props — Next 16은 동적 세그먼트를 Promise로 넘긴다.
 */
type EmployeeDetailPageProps = {
  /** 동적 세그먼트 — `employeeId` */
  params: Promise<{ employeeId: string }>;
};

/**
 * 상세 페이지 메타데이터 — 자기 경로의 canonical을 선언한다.
 *
 * @param props - {@link EmployeeDetailPageProps}
 * @returns 페이지 메타데이터
 */
export async function generateMetadata({ params }: EmployeeDetailPageProps): Promise<Metadata> {
  const { employeeId } = await params;
  return {
    title: "직원 상세",
    alternates: {
      canonical: `${env.NEXT_PUBLIC_SITE_URL}${env.NEXT_PUBLIC_BASE_PATH}${ROUTES.EMPLOYEES.DETAIL(encodeURIComponent(employeeId))}`,
    },
  };
}

/**
 * 직원 상세 페이지 (CF00301) — `/employees/[employeeId]`
 */
export default function EmployeeDetailPage() {
  return <EmployeeDetailView />;
}
