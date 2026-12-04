/**
 * 네이티브 검색 기능 유틸리티
 *
 * @description
 * 네이티브 앱에서 검색 키워드를 받아 처리하는 유틸리티입니다.
 * 네이티브 앱의 헤더에서 검색 시 웹뷰로 키워드를 전달받아 처리합니다.
 */

/**
 * 네이티브 앱 브릿지를 통한 검색 키워드 수신 설정
 *
 * @param navigateFn - 검색 키워드를 받아 페이지 이동을 처리하는 콜백 함수
 * @returns 정리(cleanup) 함수
 *
 * @description
 * 전역 window 객체에 handleNativeSearch 함수를 등록하여
 * 네이티브 앱에서 직접 호출할 수 있도록 합니다.
 *
 * Next.js App Router 환경에서는 router.push를 콜백으로 전달하세요.
 * window.location.href를 사용하면 SPA 상태가 초기화됩니다.
 *
 * @example
 * ```tsx
 * "use client";
 * import { useRouter } from "next/navigation";
 * import { useEffect } from "react";
 * import { setupNativeSearchBridge } from "@/shared/utils/webview";
 *
 * function SearchBridgeSetup() {
 *   const router = useRouter();
 *
 *   useEffect(() => {
 *     const cleanup = setupNativeSearchBridge((keyword) => {
 *       router.push(`/search?keyword=${encodeURIComponent(keyword)}`);
 *     });
 *     return cleanup;
 *   }, [router]);
 *
 *   return null;
 * }
 * ```
 */
export const setupNativeSearchBridge = (navigateFn: (keyword: string) => void): (() => void) => {
  if (typeof window === "undefined") {
    return () => void 0;
  }

  const handleNativeSearch = (keyword: string): void => {
    if (!keyword || typeof keyword !== "string") {
      console.warn("[handleNativeSearch] Invalid keyword provided:", keyword);
      return;
    }

    const trimmed = keyword.trim();
    if (!trimmed) return;

    try {
      navigateFn(trimmed);
      console.info("[handleNativeSearch] 검색 처리 완료:", trimmed);
    } catch (error) {
      console.error("[handleNativeSearch] 검색 처리 실패:", error);
    }
  };

  (window as Window & { handleNativeSearch?: (keyword: string) => void }).handleNativeSearch = handleNativeSearch;

  console.info("[setupNativeSearchBridge] 네이티브 검색 브릿지 설정 완료");

  return () => {
    (window as Window & { handleNativeSearch?: (keyword: string) => void }).handleNativeSearch = undefined;
  };
};
