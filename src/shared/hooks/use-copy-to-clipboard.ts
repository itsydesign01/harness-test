"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { copyToClipboard } from "@/shared/utils/clipboard.util";

/**
 * 클립보드 복사 훅 반환 타입
 */
export interface UseCopyToClipboardReturn {
  /** 텍스트 복사 함수 */
  copy: (text: string) => Promise<boolean>;
  /** 복사 완료 상태 (resetDelay 후 자동으로 false로 복원) */
  isCopied: boolean;
  /** 마지막으로 복사된 텍스트 */
  copiedText: string | null;
}

/**
 * 클립보드 복사 훅 (Copy to Clipboard Hook)
 *
 * 텍스트 복사 기능과 "복사됨" 피드백 상태를 함께 관리합니다.
 * resetDelay(ms) 후 isCopied가 자동으로 false로 복원됩니다.
 *
 * ## 사용 시나리오
 * - 공유 링크 복사 버튼
 * - 코드 스니펫 복사
 * - 초대 코드 복사
 *
 * @param resetDelay - 복사 상태 초기화 지연 시간 (ms, 기본값: 2000)
 * @returns 복사 함수, 복사 상태, 복사된 텍스트
 *
 * @example
 * const { copy, isCopied } = useCopyToClipboard();
 *
 * return (
 *   <button onClick={() => copy("https://example.com")}>
 *     {isCopied ? "복사됨!" : "링크 복사"}
 *   </button>
 * );
 *
 * @example
 * // 커스텀 딜레이
 * const { copy, isCopied } = useCopyToClipboard(3000);
 */
export const useCopyToClipboard = (resetDelay = 2000): UseCopyToClipboardReturn => {
  const [isCopied, setIsCopied] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const copy = useCallback(
    async (text: string): Promise<boolean> => {
      const success = await copyToClipboard(text);

      if (success) {
        setCopiedText(text);
        setIsCopied(true);

        // 이전 타이머가 있으면 정리
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }

        // resetDelay 후 isCopied를 false로 복원
        timeoutRef.current = setTimeout(() => {
          setIsCopied(false);
        }, resetDelay);
      }

      return success;
    },
    [resetDelay]
  );

  // 언마운트 시 대기 중인 타이머 정리
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return { copy, isCopied, copiedText };
};
