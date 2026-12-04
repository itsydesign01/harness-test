/**
 * 파일 관련 유틸리티
 *
 * 파일 크기 포맷팅, 확장자 검증, 이미지 미리보기 등을 처리합니다.
 * 파일 업로드 기능 구현 시 사용합니다.
 */

// ─── 상수 ───

/** 이미지 파일 허용 확장자 */
export const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "gif", "webp", "svg"] as const;

/** 문서 파일 허용 확장자 */
export const DOCUMENT_EXTENSIONS = ["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx"] as const;

/**
 * 기본 업로드 최대 파일 크기 (10MB)
 *
 * 업로드 기능마다 허용 크기가 다를 수 있어 별도의 검증 함수는 두지 않는다 —
 * 크기 검증은 소비처에서 `file.size`와 직접 비교한다.
 *
 * @example
 * if (file.size > MAX_FILE_SIZE) {
 *   setError("파일 크기는 10MB를 초과할 수 없습니다");
 *   return;
 * }
 */
export const MAX_FILE_SIZE = 10 * 1024 * 1024;

// ─── 파일 크기 포맷팅 ───

/** 파일 크기 단위 */
const SIZE_UNITS = ["Bytes", "KB", "MB", "GB", "TB"] as const;

/**
 * 파일 크기를 사람이 읽을 수 있는 형식으로 변환합니다.
 *
 * @param bytes - 파일 크기 (바이트). 음수·NaN·Infinity는 "0 Bytes"로 처리합니다.
 * @param decimals - 소수점 자릿수 (기본값: 1)
 * @returns 포맷팅된 문자열
 *
 * @example
 * formatFileSize(0) // "0 Bytes"
 * formatFileSize(1024) // "1.0 KB"
 * formatFileSize(1048576) // "1.0 MB"
 * formatFileSize(5242880) // "5.0 MB"
 * formatFileSize(1073741824) // "1.0 GB"
 * formatFileSize(Number(undefined)) // "0 Bytes"
 */
export const formatFileSize = (bytes: number, decimals = 1): string => {
  // API 응답을 Number()로 변환하는 경로에서 NaN이 들어올 수 있어 유한성까지 확인
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 Bytes";

  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const unitIndex = Math.min(i, SIZE_UNITS.length - 1);

  return `${(bytes / Math.pow(k, unitIndex)).toFixed(decimals)} ${SIZE_UNITS[unitIndex]}`;
};

// ─── 파일 확장자 검증 ───

/**
 * 파일 확장자가 허용된 목록에 포함되는지 검사합니다.
 *
 * @param fileName - 파일명 (확장자 포함). 확장자가 없으면 항상 false입니다.
 * @param allowedExtensions - 허용된 확장자 목록 (점 없이, 소문자)
 * @returns 허용된 확장자이면 true
 *
 * @example
 * isAllowedFileType("photo.jpg", ["jpg", "png", "gif"]) // true
 * isAllowedFileType("photo.JPG", ["jpg", "png", "gif"]) // true (대소문자 무관)
 * isAllowedFileType("document.exe", ["jpg", "png", "gif"]) // false
 * isAllowedFileType("jpg", ["jpg", "png", "gif"]) // false (확장자 없는 파일명)
 *
 * @example
 * // IMAGE_EXTENSIONS 상수와 함께 사용
 * isAllowedFileType(file.name, [...IMAGE_EXTENSIONS]) // 이미지 파일인지 확인
 */
export const isAllowedFileType = (fileName: string, allowedExtensions: string[]): boolean => {
  // 점이 없거나 ".gitignore"처럼 이름이 점으로 시작하면 확장자가 없는 것으로 본다
  const dotIndex = fileName.lastIndexOf(".");
  if (dotIndex <= 0) return false;

  const extension = fileName.slice(dotIndex + 1).toLowerCase();
  if (!extension) return false;

  return allowedExtensions.map((ext) => ext.toLowerCase()).includes(extension);
};

// ─── 이미지 미리보기 ───

/**
 * File 객체로부터 미리보기 URL을 생성합니다.
 *
 * URL.createObjectURL을 사용하여 브라우저 메모리에 임시 URL을 생성합니다.
 * 사용 후 반드시 revokeObjectUrl로 해제해야 메모리 누수를 방지합니다.
 *
 * @param file - File 객체
 * @returns 미리보기 URL 또는 null (이미지가 아닌 경우)
 *
 * @example
 * const handleFileSelect = (file: File) => {
 *   const previewUrl = createImagePreviewUrl(file);
 *   if (previewUrl) {
 *     setPreview(previewUrl);
 *   }
 * };
 *
 * // 컴포넌트 언마운트 또는 이미지 변경 시:
 * useEffect(() => {
 *   return () => {
 *     if (previewUrl) revokeObjectUrl(previewUrl);
 *   };
 * }, [previewUrl]);
 *
 * @example
 * // MIME 타입이 비어 있어도(일부 드래그앤드롭 경로) 확장자가 이미지면 URL을 생성한다
 * createImagePreviewUrl(new File([blob], "photo.png", { type: "" })) // "blob:..."
 */
export const createImagePreviewUrl = (file: File): string | null => {
  // 일부 브라우저/OS 조합(드래그앤드롭, 미인식 포맷)에서 file.type이 빈 문자열로 오므로,
  // MIME이 비어 있을 때만 파일명 확장자로 폴백 판정한다. MIME이 명시적으로 image/*가
  // 아닌 경우(예: application/pdf)는 기존대로 거부한다.
  const isImageByMime = file.type.startsWith("image/");
  const isImageByExtension = !file.type && isAllowedFileType(file.name, [...IMAGE_EXTENSIONS]);

  if (!isImageByMime && !isImageByExtension) {
    return null;
  }

  return URL.createObjectURL(file);
};

/**
 * 미리보기 URL을 해제합니다.
 *
 * createImagePreviewUrl로 생성한 URL의 메모리를 해제합니다.
 * 메모리 누수를 방지하기 위해 반드시 호출해야 합니다.
 *
 * @param url - 해제할 Object URL
 *
 * @example
 * // 이미지 변경 시 이전 URL 해제
 * if (previousUrl) revokeObjectUrl(previousUrl);
 * const newUrl = createImagePreviewUrl(newFile);
 */
export const revokeObjectUrl = (url: string): void => {
  URL.revokeObjectURL(url);
};
