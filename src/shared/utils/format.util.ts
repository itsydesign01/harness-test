/**
 * 포맷팅 유틸리티 함수 모음
 *
 * 날짜, 숫자, 전화번호, 금액 등의 포맷 변환을 처리합니다.
 * 한국 로케일(ko-KR) 기준으로 동작합니다.
 *
 * ## 타임존 (SSR 안전)
 * 날짜 포맷 함수는 실행 환경의 로컬 타임존이 아니라 서비스 기준 타임존(Asia/Seoul)으로
 * 고정 변환합니다. 서버(UTC)와 클라이언트(KST)가 같은 문자열을 만들어 hydration
 * mismatch가 발생하지 않습니다. 단, 실행 시각에 의존하는 "relative" 포맷은 예외입니다.
 */

// ─── 날짜 포맷 타입 ───

type DateFormat = "YYYY.MM.DD" | "YYYY-MM-DD" | "YYYY년 MM월 DD일" | "MM.DD" | "YYYY.MM.DD HH:mm" | "relative";

// ─── 내부 헬퍼 ───

/**
 * 날짜 입력값을 Date 객체로 변환합니다.
 * 유효하지 않은 날짜이면 null을 반환합니다.
 */
const toDate = (date: Date | string | number): Date | null => {
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? null : d;
};

/**
 * 서비스 기준 타임존.
 * 실행 환경(서버 UTC / 브라우저 로컬)과 무관하게 같은 결과를 내기 위해 고정합니다.
 */
const SERVICE_TIME_ZONE = "Asia/Seoul";

/** hourCycle "h23": 자정을 "24"가 아닌 "00"으로 표기 */
const partsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: SERVICE_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

/**
 * 날짜를 서비스 기준 타임존(Asia/Seoul)의 연/월/일/시/분/초 문자열로 분해합니다.
 * 각 값은 이미 2자리로 패딩된 상태입니다.
 */
const getDateParts = (date: Date) => {
  const parts = partsFormatter.formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";

  return {
    year: pick("year"),
    month: pick("month"),
    day: pick("day"),
    hour: pick("hour"),
    minute: pick("minute"),
    second: pick("second"),
  };
};

/**
 * 상대 시간을 계산합니다.
 * - 1분 미만: "방금 전"
 * - 1시간 미만: "N분 전"
 * - 24시간 미만: "N시간 전"
 * - 1일~6일: "어제", "N일 전"
 * - 7일 이상: "YYYY.MM.DD" 형식
 * - 미래 시각: "YYYY.MM.DD" 형식 (경과 시간만 다루므로 상대 표현을 붙이지 않음)
 *
 * 실행 시각(new Date()) 기준으로 계산하므로 클라이언트 전용입니다.
 * 서버 렌더에 쓰면 렌더 시점·타임존에 따라 hydration mismatch가 생길 수 있습니다.
 */
const getRelativeTime = (date: Date): string => {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();

  // 미래 시각(클럭 스큐·예약 발행 콘텐츠)이 "방금 전"으로 뭉개지지 않도록 절대 날짜로 표시
  if (diffMs < 0) {
    const { year, month, day } = getDateParts(date);
    return `${year}.${month}.${day}`;
  }

  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSeconds < 60) return "방금 전";
  if (diffMinutes < 60) return `${diffMinutes}분 전`;
  if (diffHours < 24) return `${diffHours}시간 전`;
  if (diffDays === 1) return "어제";
  if (diffDays < 7) return `${diffDays}일 전`;

  // 7일 이상이면 날짜 표시
  const { year, month, day } = getDateParts(date);
  return `${year}.${month}.${day}`;
};

// ─── 날짜 포맷팅 ───

/**
 * 날짜를 지정된 형식의 문자열로 변환합니다.
 *
 * 서비스 기준 타임존(Asia/Seoul)으로 변환하므로 서버·클라이언트 결과가 항상 같습니다.
 * "relative" 포맷은 실행 시각 기준이므로 클라이언트 전용입니다.
 *
 * @param date - 변환할 날짜 (Date 객체, ISO 문자열, 타임스탬프)
 * @param format - 출력 형식 (기본값: "YYYY.MM.DD")
 * @returns 포맷팅된 날짜 문자열. 유효하지 않은 날짜는 빈 문자열 반환
 *
 * @example
 * formatDate("2025-01-15") // "2025.01.15"
 * formatDate("2025-01-15T14:30:00Z", "YYYY년 MM월 DD일") // "2025년 01월 15일" (UTC 14:30 = KST 23:30, 같은 날)
 * formatDate(new Date(), "relative") // "방금 전"
 * formatDate(1705276800000, "YYYY-MM-DD") // "2024-01-15" (2024-01-15T00:00:00Z = KST 09:00)
 */
export const formatDate = (date: Date | string | number, format: DateFormat = "YYYY.MM.DD"): string => {
  const d = toDate(date);
  if (!d) return "";

  if (format === "relative") {
    return getRelativeTime(d);
  }

  const { year, month, day, hour, minute } = getDateParts(d);

  switch (format) {
    case "YYYY.MM.DD":
      return `${year}.${month}.${day}`;
    case "YYYY-MM-DD":
      return `${year}-${month}-${day}`;
    case "YYYY년 MM월 DD일":
      return `${year}년 ${month}월 ${day}일`;
    case "MM.DD":
      return `${month}.${day}`;
    case "YYYY.MM.DD HH:mm":
      return `${year}.${month}.${day} ${hour}:${minute}`;
    default:
      return `${year}.${month}.${day}`;
  }
};

// ─── 숫자 포맷팅 ───

/**
 * 숫자에 천 단위 콤마를 추가합니다.
 *
 * @param value - 포맷팅할 숫자 또는 숫자 문자열
 * @returns 콤마가 추가된 문자열. 유효하지 않은 값은 "0" 반환
 *
 * @example
 * formatNumber(1234567) // "1,234,567"
 * formatNumber("1234567") // "1,234,567"
 * formatNumber(-1234.56) // "-1,234.56"
 * formatNumber(0) // "0"
 */
export const formatNumber = (value: number | string): string => {
  const num = typeof value === "string" ? Number(value) : value;

  if (Number.isNaN(num)) return "0";

  return num.toLocaleString("ko-KR");
};

/**
 * 금액을 한국 원화(KRW) 형식으로 포맷팅합니다.
 *
 * @param amount - 금액 (숫자 또는 숫자 문자열)
 * @param options - 포맷팅 옵션
 * @param options.showUnit - "원" 단위 표시 여부 (기본값: true)
 * @param options.showSign - 부호(+/-) 표시 여부 (기본값: false)
 * @returns 포맷팅된 금액 문자열
 *
 * @example
 * formatCurrency(15000) // "15,000원"
 * formatCurrency(15000, { showUnit: false }) // "15,000"
 * formatCurrency(-5000, { showSign: true }) // "-5,000원"
 * formatCurrency(5000, { showSign: true }) // "+5,000원"
 */
export const formatCurrency = (
  amount: number | string,
  options?: { showUnit?: boolean; showSign?: boolean }
): string => {
  const { showUnit = true, showSign = false } = options || {};
  const num = typeof amount === "string" ? Number(amount) : amount;

  if (Number.isNaN(num)) return showUnit ? "0원" : "0";

  const formatted = Math.abs(num).toLocaleString("ko-KR");
  const sign = showSign && num > 0 ? "+" : num < 0 ? "-" : "";
  const unit = showUnit ? "원" : "";

  return `${sign}${formatted}${unit}`;
};

// ─── 전화번호 포맷팅 ───

/**
 * 전화번호를 한국 형식으로 포맷팅합니다.
 * 숫자만 추출하여 하이픈을 자동으로 삽입합니다.
 *
 * 지원하는 형식:
 * - 휴대폰: 010-XXXX-XXXX, 011-XXX-XXXX
 * - 서울: 02-XXXX-XXXX, 02-XXX-XXXX
 * - 지역번호: 031-XXXX-XXXX
 * - 대표번호: 1588-XXXX, 1544-XXXX
 *
 * @param phoneNumber - 원본 전화번호 문자열
 * @returns 포맷팅된 전화번호. 유효하지 않으면 원본 반환
 *
 * @example
 * formatPhoneNumber("01012345678") // "010-1234-5678"
 * formatPhoneNumber("0212345678") // "02-1234-5678"
 * formatPhoneNumber("03112345678") // "031-1234-5678"
 * formatPhoneNumber("15881234") // "1588-1234"
 */
export const formatPhoneNumber = (phoneNumber: string): string => {
  // 숫자만 추출
  const digits = phoneNumber.replace(/\D/g, "");

  // 대표번호 (1588, 1544, 1566 등)
  if (/^1\d{7}$/.test(digits)) {
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }

  // 서울 지역번호 (02)
  if (digits.startsWith("02")) {
    if (digits.length === 9) {
      return `02-${digits.slice(2, 5)}-${digits.slice(5)}`;
    }
    if (digits.length === 10) {
      return `02-${digits.slice(2, 6)}-${digits.slice(6)}`;
    }
  }

  // 휴대폰 및 일반 지역번호 (3자리)
  if (digits.length === 10) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 11) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
  }

  // 그 외: 원본 반환
  return phoneNumber;
};

// ─── 텍스트 포맷팅 ───

/**
 * 문자열을 지정된 길이로 자르고 말줄임표(...)를 추가합니다.
 *
 * 길이는 UTF-16 코드유닛이 아니라 코드포인트 기준으로 셉니다. (이모지가 반토막 나지 않음)
 *
 * @param text - 원본 문자열
 * @param maxLength - 최대 길이 (기본값: 20)
 * @param suffix - 말줄임 문자 (기본값: "...")
 * @returns 잘린 문자열. 원본이 maxLength 이하이면 그대로 반환
 *
 * @example
 * truncateText("이것은 매우 긴 텍스트입니다", 10) // "이것은 매우 긴 텍..."
 * truncateText("짧은 텍스트", 20) // "짧은 텍스트"
 * truncateText("Custom suffix", 10, "…") // "Custom suf…"
 * truncateText("가나다라마🎉바사", 6) // "가나다라마🎉..."
 */
export const truncateText = (text: string, maxLength = 20, suffix = "..."): string => {
  const characters = Array.from(text);
  if (characters.length <= maxLength) return text;
  return characters.slice(0, maxLength).join("") + suffix;
};

/**
 * 사업자등록번호를 포맷팅합니다.
 *
 * @param number - 사업자등록번호 (숫자만, 10자리)
 * @returns 포맷팅된 사업자등록번호 (XXX-XX-XXXXX)
 *
 * @example
 * formatBusinessNumber("1234567890") // "123-45-67890"
 */
export const formatBusinessNumber = (number: string): string => {
  const digits = number.replace(/\D/g, "");

  if (digits.length !== 10) return number;

  return `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`;
};

// ─── 날짜/시간 포맷팅 (API 연동용) ───

/**
 * 날짜를 "YYYY-MM-DD HH:MM:SS" 형식으로 포맷팅합니다.
 *
 * 서비스 기준 타임존(Asia/Seoul)으로 변환하므로 서버·클라이언트 결과가 항상 같습니다.
 *
 * @param dateString - ISO 8601 형식의 날짜 문자열
 * @returns 포맷팅된 날짜+시간 문자열
 *
 * @example
 * formatDateTime("2025-01-15T14:30:00Z") // "2025-01-15 23:30:00" (UTC 14:30 = KST 23:30)
 * formatDateTime("2025-01-15T14:30:00") // 타임존 없는 입력은 실행 환경 기준으로 해석된 뒤 KST로 표기됨
 */
export const formatDateTime = (dateString: string): string => {
  const d = toDate(dateString);
  if (!d) return "";

  const { year, month, day, hour, minute, second } = getDateParts(d);

  return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
};

/**
 * 날짜를 API 파라미터 형식으로 변환합니다. (YYYY-MM-DD)
 *
 * 서비스 기준 타임존(Asia/Seoul)으로 변환하므로 화면 표기(formatDate)·역변환
 * (parseDateFromQuery)과 항상 같은 날짜를 가리킵니다.
 *
 * @param date - 변환할 Date 객체
 * @returns YYYY-MM-DD 형식의 문자열. 유효하지 않은 날짜는 빈 문자열 반환
 *
 * @example
 * formatDateToApiParam(new Date("2025-01-15")) // "2025-01-15"
 */
export const formatDateToApiParam = (date: Date): string => {
  if (Number.isNaN(date.getTime())) return "";

  const { year, month, day } = getDateParts(date);
  return `${year}-${month}-${day}`;
};

/**
 * 쿼리 스트링에서 날짜를 파싱합니다.
 *
 * @param dateStr - 쿼리 스트링의 날짜 문자열 (YYYY-MM-DD)
 * @returns Date 객체 (파싱 실패 시 오늘 날짜 반환)
 *
 * @example
 * parseDateFromQuery("2025-01-15") // Date("2025-01-15")
 * parseDateFromQuery(null) // new Date()
 */
export const parseDateFromQuery = (dateStr: string | null): Date => {
  if (!dateStr) return new Date();
  const d = toDate(dateStr);
  return d ?? new Date();
};
