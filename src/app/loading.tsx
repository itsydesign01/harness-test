// ============================================
// 1. 컴포넌트
// ============================================
/**
 * 전역 로딩 페이지
 *
 * 페이지 전환 또는 Suspense 경계에서 데이터 로딩 중 표시됩니다.
 *
 * @see {@link https://nextjs.org/docs/app/api-reference/file-conventions/loading}
 */
const Loading = () => {
  return (
    <div role="status" className="flex min-h-screen items-center justify-center">
      <div
        aria-hidden="true"
        className="h-8 w-8 animate-spin rounded-full border-4 border-line-normal-normal border-t-primary-normal"
      />
      <span className="sr-only">로딩 중</span>
    </div>
  );
};

// ============================================
// 2. Export
// ============================================
export default Loading;
