import type { Metadata } from "next";

import { env } from "@/shared/config";
import { ROUTES } from "@/shared/constants";

import { EmployeeList } from "@/features/employee";

// TODO: 로그인 사용자의 소속(제휴단체명) 조회로 교체 (connect-api) — Figma CF00101 샘플 값
const SAMPLE_ORGANIZATION_NAME = "빌드인";

// page.tsx는 default export만 허용하는 lint 규칙과 Next의 metadata named export 규약을
// 함께 만족시키기 위해 선언과 export를 분리한다.
const metadata: Metadata = {
  title: "본사 직원 목록",
  // 하위 페이지는 루트 canonical(사이트 홈)을 상속하지 않도록 자기 경로를 선언한다.
  alternates: {
    canonical: `${env.NEXT_PUBLIC_SITE_URL}${env.NEXT_PUBLIC_BASE_PATH}${ROUTES.EMPLOYEES.HEADQUARTERS}`,
  },
};

export { metadata };

/**
 * 본사 직원 목록 페이지 (`/employees/headquarters`, CF00101)
 */
const HeadquartersEmployeesPage = () => {
  return <EmployeeList listType="headquarters" organizationName={SAMPLE_ORGANIZATION_NAME} />;
};

export default HeadquartersEmployeesPage;
