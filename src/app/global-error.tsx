"use client";

// ============================================
// 1. Import
// ============================================
import { useEffect } from "react";

// theme.ts는 직접 경로로만 import한다 — @/shared/config 배럴은 env.ts를 함께 끌어오는데,
// env.ts는 프로덕션 형식 오류 시 모듈 평가 시점에 throw하므로 최후 폴백인 이 화면까지 함께 깨질 수 있다.
import { customThemeTokens } from "@/shared/config/theme";

// ============================================
// 2. 타입
// ============================================
/**
 * GlobalError 컴포넌트 Props
 */
interface GlobalErrorProps {
  /** Next.js가 전달하는 에러 객체 */
  error: Error & { digest?: string };
  /** 에러 복구 함수 (ErrorBoundary 리셋) */
  reset: () => void;
}

// ============================================
// 3. 컴포넌트
// ============================================
/**
 * 최상위 전역 에러 바운더리 페이지
 *
 * 루트 layout·Providers에서 발생한 에러까지 캐치하는 최후의 폴백입니다.
 * 루트 layout을 대체하므로 자체적으로 `<html>`/`<body>`를 렌더해야 하며,
 * globals.css(DS 스타일)가 로드되지 않은 상태를 전제로 인라인 스타일만 사용합니다.
 *
 * @param props - GlobalErrorProps
 *
 * @see {@link https://nextjs.org/docs/app/api-reference/file-conventions/error#global-error}
 */
const GlobalError = ({ error, reset }: GlobalErrorProps) => {
  // 3-1. useEffect
  useEffect(() => {
    console.error(error);
  }, [error]);

  // 3-2. 렌더링
  return (
    <html lang="ko">
      <body
        style={{
          display: "flex",
          minHeight: "100dvh",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "16px",
          margin: 0,
          padding: "0 16px",
          textAlign: "center",
          fontFamily: "Pretendard, sans-serif",
        }}
      >
        <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 700 }}>문제가 발생했습니다</h2>
        {/* 원본 메시지는 백엔드 상세가 실려 올 수 있어 화면에 노출하지 않는다 — 콘솔·모니터링 경로로만 보낸다. */}
        <p style={{ margin: 0, fontSize: "14px", color: "rgba(55, 56, 60, 0.61)" }}>
          일시적인 문제일 수 있습니다. 잠시 후 다시 시도해 주세요.
        </p>
        {error.digest && (
          <p style={{ margin: 0, fontSize: "12px", color: "rgba(55, 56, 60, 0.28)" }}>오류 코드: {error.digest}</p>
        )}
        <button
          onClick={reset}
          style={{
            border: "none",
            borderRadius: "10px",
            backgroundColor: customThemeTokens.colors["primary-normal"],
            padding: "10px 16px",
            fontSize: "14px",
            color: "#ffffff",
            cursor: "pointer",
          }}
        >
          다시 시도
        </button>
      </body>
    </html>
  );
};

// ============================================
// 4. Export
// ============================================
export default GlobalError;
