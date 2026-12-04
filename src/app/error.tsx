"use client";

// ============================================
// 1. Import
// ============================================
import { useEffect } from "react";

import { SolidPrimary } from "@itandsy/design-system";

// ============================================
// 2. 타입
// ============================================
/**
 * Error 컴포넌트 Props
 */
interface ErrorProps {
  /** Next.js가 전달하는 에러 객체 */
  error: Error & { digest?: string };
  /** 에러 복구 함수 (ErrorBoundary 리셋) */
  reset: () => void;
}

// ============================================
// 3. 컴포넌트
// ============================================
/**
 * 전역 에러 바운더리 페이지
 *
 * 렌더링 중 발생한 예기치 못한 에러를 캐치하여 표시합니다.
 * 사용자에게는 고정 안내 문구와 digest(서버 로그 대조용)만 보여주고 재시도 인터페이스를 제공합니다.
 *
 * @param props - ErrorProps
 *
 * @see {@link https://nextjs.org/docs/app/api-reference/file-conventions/error}
 */
const Error = ({ error, reset }: ErrorProps) => {
  // 3-1. useEffect
  useEffect(() => {
    console.error(error);
  }, [error]);

  // 3-2. 렌더링
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h2 className="text-heading5-bold text-label-normal">문제가 발생했습니다</h2>
      <p className="text-label1-normal-regular text-label-alternative">
        일시적인 문제일 수 있습니다. 잠시 후 다시 시도해 주세요.
      </p>
      {/* 원본 메시지는 백엔드 상세가 실려 올 수 있어 화면에 노출하지 않는다 — 콘솔·모니터링 경로로만 보낸다. */}
      {error.digest && <p className="text-caption1-regular text-label-assistive">오류 코드: {error.digest}</p>}
      <SolidPrimary onClick={reset}>다시 시도</SolidPrimary>
    </div>
  );
};

// ============================================
// 4. Export
// ============================================
export default Error;
