import { cn } from "@itandsy/design-system";

import type { EmptyStateProps } from "@/shared/types/common.type";

/**
 * 데이터 없음(Empty) 공통 표시 — 조회 결과 0건·미생성 상태에 안내 문구와 행동 유도를 노출한다.
 * 문구는 화면정의서의 확정값을 그대로 전달받는다(컴포넌트가 기본 문구를 지어내지 않는다).
 */
const EmptyState = ({ icon, title, description, action, className }: EmptyStateProps) => {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-y-2 px-4 py-12 text-center", className)}>
      {icon && <div aria-hidden="true">{icon}</div>}
      <p className="text-body1-normal-bold text-label-normal">{title}</p>
      {description && <p className="text-body2-normal-regular text-label-alternative">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
};

export default EmptyState;
