import type { Metadata } from "next";

import { StaffListView } from "@/features/staff";

// page.tsx는 default export만 허용하는 lint 규칙과 Next의 metadata named export 규약을
// 함께 만족시키기 위해 선언과 export를 분리한다.
const metadata: Metadata = {
  title: "협력사 직원 목록",
};

export { metadata };

/**
 * 협력사 직원 목록 페이지 (CF00201)
 */
const PartnerStaffPage = () => {
  return <StaffListView listType="partner" />;
};

export default PartnerStaffPage;
