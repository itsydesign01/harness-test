import { cn } from "@itandsy/design-system";

import type { FieldErrorTextProps } from "@/shared/types/common.type";

/**
 * 폼 필드 인라인 오류 문구 — 검증 실패 시 입력 요소 아래에 노출한다.
 * message가 없으면 렌더하지 않는다. 입력 요소의 aria-describedby가 이 id를 가리키게 연결한다.
 */
const FieldErrorText = ({ message, id, className }: FieldErrorTextProps) => {
  if (!message) return null;

  return (
    <p id={id} role="alert" className={cn("mt-1 text-label1-normal-regular text-status-negative", className)}>
      {message}
    </p>
  );
};

export default FieldErrorText;
