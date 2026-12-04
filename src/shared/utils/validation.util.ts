/**
 * 유효성 검사 유틸리티 함수 모음
 *
 * 이메일, 전화번호, 비밀번호 등의 입력값 유효성을 검증합니다.
 * 한국 로케일 기준의 검증 패턴을 포함합니다.
 */

/**
 * 이메일 주소 유효성 검사
 *
 * RFC 5322 간소화 버전으로 대부분의 유효한 이메일 형식을 검증합니다.
 *
 * @param email - 검사할 이메일 주소
 * @returns 유효한 이메일이면 true
 *
 * @example
 * isValidEmail("user@example.com") // true
 * isValidEmail("user@sub.domain.com") // true
 * isValidEmail("invalid-email") // false
 * isValidEmail("@no-local.com") // false
 */
export const isValidEmail = (email: string): boolean => {
  // 기본 빈 값 검사
  if (!email || typeof email !== "string") return false;

  const emailRegex =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  return emailRegex.test(email);
};

/**
 * 한국 휴대폰 번호 유효성 검사
 *
 * 하이픈·공백 포함/미포함 모두 허용하며, 그 외 문자가 섞이면 거부합니다.
 * 010은 가입자번호 8자리, 구번호(011·016~019)는 7~8자리를 허용합니다.
 *
 * @param phone - 검사할 전화번호
 * @returns 유효한 휴대폰 번호이면 true
 *
 * @example
 * isValidPhoneNumber("010-1234-5678") // true
 * isValidPhoneNumber("01012345678") // true
 * isValidPhoneNumber("011-123-4567") // true
 * isValidPhoneNumber("0101234567") // false (010은 11자리)
 * isValidPhoneNumber("abc010-1234-5678") // false (숫자·하이픈 외 문자)
 * isValidPhoneNumber("123-456") // false
 */
export const isValidPhoneNumber = (phone: string): boolean => {
  if (!phone || typeof phone !== "string") return false;

  // 숫자·하이픈·공백 외 문자가 섞이면 거부 (원본 문자열이 그대로 저장되는 것을 방지)
  if (/[^\d\s-]/.test(phone)) return false;

  const digits = phone.replace(/\D/g, "");

  // 010-XXXX-XXXX (11자리)
  if (/^010\d{8}$/.test(digits)) return true;

  // 구번호 011·016~019 (10~11자리)
  return /^01[16789]\d{7,8}$/.test(digits);
};

/**
 * 비밀번호 강도 검사
 *
 * 다음 조건을 확인합니다:
 * - 최소 8자 이상
 * - 영문 소문자 포함
 * - 영문 대문자 포함
 * - 숫자 포함
 * - 특수문자 포함
 *
 * @param password - 검사할 비밀번호
 * @returns 검사 결과 객체 { isValid, errors }
 *
 * @example
 * validatePassword("Abc123!@#")
 * // { isValid: true, errors: [] }
 *
 * validatePassword("abc")
 * // { isValid: false, errors: ["최소 8자 이상이어야 합니다", "영문 대문자를 포함해야 합니다", ...] }
 */
export const validatePassword = (password: string): { isValid: boolean; errors: string[] } => {
  // formData.get("password") 같은 느슨한 소비처가 null·File을 넘겨도 크래시하지 않도록
  // 비문자열은 빈 문자열로 정규화해 기존 검사(길이·문자 조합)로 수렴시킨다
  const value = typeof password === "string" ? password : "";
  const errors: string[] = [];

  if (value.length < 8) {
    errors.push("최소 8자 이상이어야 합니다");
  }

  if (!/[a-z]/.test(value)) {
    errors.push("영문 소문자를 포함해야 합니다");
  }

  if (!/[A-Z]/.test(value)) {
    errors.push("영문 대문자를 포함해야 합니다");
  }

  if (!/\d/.test(value)) {
    errors.push("숫자를 포함해야 합니다");
  }

  if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(value)) {
    errors.push("특수문자를 포함해야 합니다");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * 사업자등록번호 유효성 검사 (체크섬 검증 포함)
 *
 * 국세청 사업자등록번호 체크섬 알고리즘을 사용합니다.
 * 10자리 숫자의 가중합을 계산하여 마지막 자리와 비교합니다.
 *
 * @param number - 검사할 사업자등록번호 (숫자 10자리, 하이픈 포함 가능)
 * @returns 유효한 사업자등록번호이면 true
 *
 * @example
 * isValidBusinessNumber("123-45-67890") // 체크섬에 따라 true/false
 * isValidBusinessNumber("1234567890") // 체크섬에 따라 true/false
 */
export const isValidBusinessNumber = (number: string): boolean => {
  // 숫자만 추출
  const digits = number.replace(/\D/g, "");

  if (digits.length !== 10) return false;

  // 국세청 체크섬 가중치 (앞 9자리에 대응)
  const weights = [1, 3, 7, 1, 3, 7, 1, 3, 5];

  // 위에서 10자리를 확정했으므로 charAt은 항상 한 자리 숫자를 돌려준다
  const weightedSum = weights.reduce((acc, weight, i) => acc + Number(digits.charAt(i)) * weight, 0);

  // 9번째 자리(인덱스 8)의 추가 계산
  const sum = weightedSum + Math.floor((Number(digits.charAt(8)) * 5) / 10);

  // 체크섬 검증: (10 - (합계 % 10)) % 10 === 마지막 자리
  const checkDigit = (10 - (sum % 10)) % 10;
  return checkDigit === Number(digits.charAt(9));
};

/**
 * URL 유효성 검사
 *
 * URL 생성자를 사용하여 유효한 URL인지 확인합니다.
 * http, https 프로토콜만 허용합니다.
 *
 * @param url - 검사할 URL 문자열
 * @returns 유효한 URL이면 true
 *
 * @example
 * isValidUrl("https://example.com") // true
 * isValidUrl("http://sub.domain.co.kr/path?q=1") // true
 * isValidUrl("not-a-url") // false
 * isValidUrl("ftp://invalid.com") // false
 */
export const isValidUrl = (url: string): boolean => {
  if (!url || typeof url !== "string") return false;

  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};
