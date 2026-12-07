import type { Metadata } from "next";

import { StaffDetailView } from "@/features/staff";

// page.tsx는 default export만 허용하는 lint 규칙과 Next의 metadata named export 규약을
// 함께 만족시키기 위해 선언과 export를 분리한다.
const metadata: Metadata = {
  title: "직원 상세",
};

export { metadata };

/**
 * 직원 상세 페이지 (CF00301) — 본사·협력사 공용
 */
const StaffDetailPage = async ({ params }: PageProps<"/staff/[id]">) => {
  const { id } = await params;
  return <StaffDetailView staffId={id} />;
};

export default StaffDetailPage;
