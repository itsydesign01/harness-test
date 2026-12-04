/**
 * 클립보드 유틸리티 (Clipboard Utility)
 *
 * 텍스트를 클립보드에 복사하는 유틸리티입니다.
 * navigator.clipboard API를 우선 사용하고,
 * HTTP 환경 등에서 미지원 시 document.execCommand("copy") 폴백을 사용합니다.
 */

/**
 * 텍스트를 클립보드에 복사합니다.
 *
 * ## 동작 방식
 * 1. navigator.clipboard.writeText 시도 (HTTPS 환경)
 * 2. 실패 시 document.execCommand("copy") 폴백 (HTTP 환경)
 *
 * @param text - 복사할 텍스트
 * @returns 복사 성공 여부. SSR 환경에서는 즉시 false를 반환합니다.
 *
 * @example
 * const success = await copyToClipboard("https://example.com");
 * if (success) toast.success("링크가 복사되었습니다");
 */
export const copyToClipboard = async (text: string): Promise<boolean> => {
  // SSR 환경에는 navigator·document가 없다
  if (typeof window === "undefined") return false;

  // navigator.clipboard API 사용 (HTTPS 환경)
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // clipboard API 실패 시 폴백으로 진행
    }
  }

  // document.execCommand 폴백 (HTTP 환경 등)
  try {
    const textArea = document.createElement("textarea");
    textArea.value = text;

    // 화면에 보이지 않도록 스타일 설정
    textArea.style.position = "fixed";
    textArea.style.left = "-9999px";
    textArea.style.top = "-9999px";
    textArea.style.opacity = "0";

    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();

    const success = document.execCommand("copy");
    document.body.removeChild(textArea);

    return success;
  } catch {
    return false;
  }
};
