import type { Metadata } from "next";

import { env } from "@/shared/config";
import { ROUTES } from "@/shared/constants";

import EmployeeListView from "@/app/(admin)/employees/_components/EmployeeListView";

// page.tsx는 default export만 허용하는 lint 규칙과 Next의 metadata named export 규약을
// 함께 만족시키기 위해 선언과 export를 분리한다.
const metadata: Metadata = {
  title: "협력사 직원 목록",
  alternates: {
    canonical: `${env.NEXT_PUBLIC_SITE_URL}${env.NEXT_PUBLIC_BASE_PATH}${ROUTES.EMPLOYEES.PARTNERS}`,
  },
};

export { metadata };

/**
 * 협력사 직원 목록 페이지 (CF00201) — `/employees/partners`
 */
export default function PartnersEmployeesPage() {
  return <EmployeeListView rootTitle="제휴단체명" listTitle="협력사 직원 목록" companyColumnLabel="하청업체명" />;
}
