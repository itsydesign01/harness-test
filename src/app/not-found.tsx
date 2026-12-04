// ============================================
// 1. Import
// ============================================
import Link from "next/link";

import { SolidPrimary } from "@itandsy/design-system";

import { ROUTES } from "@/shared/constants";

// ============================================
// 2. 컴포넌트
// ============================================
/**
 * 404 Not Found 페이지
 *
 * 존재하지 않는 경로로 접근하거나 `notFound()` 함수 호출 시 표시됩니다.
 *
 * @see {@link https://nextjs.org/docs/app/api-reference/file-conventions/not-found}
 */
const NotFound = () => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h2 className="text-heading1-bold text-label-normal">404</h2>
      <p className="text-label1-normal-regular text-label-alternative">페이지를 찾을 수 없습니다.</p>
      <SolidPrimary asChild>
        <Link href={ROUTES.MAIN.HOME}>홈으로 돌아가기</Link>
      </SolidPrimary>
    </div>
  );
};

// ============================================
// 3. Export
// ============================================
export default NotFound;
