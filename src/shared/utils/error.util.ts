/**
 * 에러 정규화 유틸리티
 *
 * 다양한 형태의 에러(AxiosError, Error, string, unknown)를
 * 일관된 형식으로 변환하여 UI에서 사용할 수 있게 합니다.
 *
 * ## 사용 시나리오
 * 1. API 호출 실패 시 toast 메시지 표시
 * 2. 폼 제출 실패 시 필드별 에러 표시
 * 3. 네트워크 에러 감지하여 오프라인 배너 표시
 * 4. 에러 로깅/모니터링
 */

import axios, { type AxiosError } from "axios";

import type { ApiError } from "@/shared/types";

/**
 * 정규화된 에러 객체 타입
 */
export interface NormalizedError {
  /** 사용자에게 표시할 메시지 */
  message: string;
  /** HTTP 상태 코드 (API 에러인 경우) */
  statusCode: number | null;
  /** 필드별 유효성 검사 에러 (API 에러인 경우) */
  fieldErrors: Record<string, string[]> | null;
  /** 원본 에러 객체 (디버깅용) */
  original: unknown;
}

/** 기본 에러 메시지 */
const DEFAULT_ERROR_MESSAGE = "오류가 발생했습니다";

/**
 * 다양한 에러 타입을 정규화된 형태로 변환합니다.
 *
 * 지원하는 에러 타입:
 * - AxiosError → response.data에서 message, errors 추출
 * - Error → message 추출
 * - string → 문자열 자체를 message로 사용
 * - unknown → fallbackMessage 사용
 *
 * @param error - 정규화할 에러 객체
 * @param fallbackMessage - 에러 메시지를 추출할 수 없을 때 사용할 기본 메시지
 * @returns 정규화된 에러 객체
 *
 * @example
 * try {
 *   await api.createPost(data);
 * } catch (error) {
 *   const normalized = normalizeError(error);
 *   toast.error(normalized.message);
 *
 *   if (normalized.fieldErrors) {
 *     // 필드별 에러 표시
 *     Object.entries(normalized.fieldErrors).forEach(([field, errors]) => {
 *       setFieldError(field, errors[0]);
 *     });
 *   }
 * }
 */
export const normalizeError = (error: unknown, fallbackMessage: string = DEFAULT_ERROR_MESSAGE): NormalizedError => {
  // AxiosError (API 응답 에러)
  if (isAxiosError(error)) {
    const responseData = error.response?.data;

    return {
      // ??로 비교해 서버가 의도적으로 보낸 빈 문자열 message(필드 에러만 전달하는 패턴)를 삼키지 않는다
      message: responseData?.message ?? (error.message || fallbackMessage),
      statusCode: error.response?.status || null,
      fieldErrors: responseData?.errors || null,
      original: error,
    };
  }

  // 일반 JavaScript Error
  if (error instanceof Error) {
    return {
      message: error.message || fallbackMessage,
      statusCode: null,
      fieldErrors: null,
      original: error,
    };
  }

  // 문자열 에러
  if (typeof error === "string") {
    return {
      message: error,
      statusCode: null,
      fieldErrors: null,
      original: error,
    };
  }

  // 알 수 없는 에러
  return {
    message: fallbackMessage,
    statusCode: null,
    fieldErrors: null,
    original: error,
  };
};

/**
 * 에러에서 사용자에게 표시할 메시지만 추출합니다.
 * normalizeError의 간편 버전입니다.
 *
 * @param error - 에러 객체
 * @param fallbackMessage - 기본 메시지 (기본값: "오류가 발생했습니다")
 * @returns 에러 메시지 문자열
 *
 * @example
 * catch (error) {
 *   toast.error(getErrorMessage(error));
 * }
 *
 * @example
 * catch (error) {
 *   toast.error(getErrorMessage(error, "게시글 작성에 실패했습니다"));
 * }
 */
export const getErrorMessage = (error: unknown, fallbackMessage: string = DEFAULT_ERROR_MESSAGE): string => {
  return normalizeError(error, fallbackMessage).message;
};

/**
 * AxiosError인지 타입 가드
 *
 * axios.isAxiosError를 래핑하여 ApiError 타입으로 제네릭을 제한합니다.
 *
 * @param error - 검사할 에러 객체
 * @returns AxiosError<ApiError>이면 true
 *
 * @example
 * if (isAxiosError(error)) {
 *   // error.response?.data.message 접근 가능
 *   // error.response?.data.errors 접근 가능
 * }
 */
export const isAxiosError = (error: unknown): error is AxiosError<ApiError> => {
  return axios.isAxiosError(error);
};

/**
 * 네트워크 에러(오프라인, 타임아웃 등)인지 확인합니다.
 *
 * 네트워크 에러의 특징:
 * - error.response가 없음 (서버 응답을 받지 못함)
 * - error.code가 "ERR_NETWORK" 또는 "ECONNABORTED"
 *
 * @param error - 검사할 에러 객체
 * @returns 네트워크 에러이면 true
 *
 * @example
 * if (isNetworkError(error)) {
 *   toast.error("네트워크 연결을 확인해주세요");
 * }
 */
export const isNetworkError = (error: unknown): boolean => {
  if (!isAxiosError(error)) return false;

  // 서버 응답이 없으면 네트워크 에러
  if (!error.response) return true;

  // 타임아웃 에러
  if (error.code === "ECONNABORTED") return true;

  // 네트워크 에러
  if (error.code === "ERR_NETWORK") return true;

  return false;
};
