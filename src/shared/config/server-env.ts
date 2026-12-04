/**
 * 서버 전용 환경 변수 스키마 (Zod)
 *
 * `server-only`를 import하므로 클라이언트 컴포넌트가 이 모듈을 끌어오면 **빌드가 실패한다**.
 * 이것이 의도다 — 서버 비밀값이 클라이언트 번들로 새는 경로를 컴파일 타임에 끊는다.
 *
 * ⚠️ `@/shared/config` 배럴에 절대 re-export하지 말 것. 배럴은 클라이언트가 import하므로
 *    그 순간 모든 클라이언트 컴포넌트의 빌드가 깨진다. 직접 경로로 import한다.
 */
import { z } from "zod";

import { emptyAsUndefined, env } from "@/shared/config/env";

// `server-only`는 패키지 해석 단계에서 클라이언트 번들을 막는 가드라 import 위치와 무관하다.
// (simple-import-sort의 그룹 설정상 부작용 import가 마지막으로 정렬된다)
import "server-only";

const serverEnvSchema = z.object({
  /**
   * 서버에서 호출할 API의 절대 URL.
   * 브라우저는 `/api/v1` 같은 상대 경로로 충분하지만 서버 런타임에는 origin이 없어
   * 상대 경로로 fetch하면 `ERR_INVALID_URL`이 난다.
   */
  API_INTERNAL_BASE_URL: z.preprocess(emptyAsUndefined, z.url().optional()),
});

const parsed = serverEnvSchema.safeParse({
  API_INTERNAL_BASE_URL: process.env.API_INTERNAL_BASE_URL,
});

if (!parsed.success) {
  const detail = parsed.error.issues
    .map((issue) => `  - ${issue.path.map(String).join(".")}: ${issue.message}`)
    .join("\n");

  // env.ts와 같은 검증 정책 — 형식 오류는 프로덕션에서만 차단하고 개발에서는 기본값으로 진행
  if (process.env.NODE_ENV === "production") {
    throw new Error(`서버 환경 변수 검증에 실패했습니다.\n${detail}`);
  }
  console.error(`[server-env] 서버 환경 변수 형식이 올바르지 않아 기본값으로 대체합니다.\n${detail}`);
}

/** 검증된 서버 환경 변수. */
export const serverEnv = parsed.success ? parsed.data : serverEnvSchema.parse({});

/**
 * 서버 fetch가 쓸 API 베이스 URL을 절대 URL로 확정한다.
 *
 * 우선순위:
 * 1. `API_INTERNAL_BASE_URL` — 클러스터 내부 주소 등 서버 전용 경로가 따로 있는 경우
 * 2. `NEXT_PUBLIC_API_BASE_URL`이 이미 절대 URL인 경우 그대로
 * 3. `NEXT_PUBLIC_SITE_URL` + `NEXT_PUBLIC_API_BASE_URL` (상대 경로를 사이트 origin에 붙임)
 */
export const getServerApiBaseUrl = (): string => {
  if (serverEnv.API_INTERNAL_BASE_URL) return serverEnv.API_INTERNAL_BASE_URL;
  if (env.NEXT_PUBLIC_API_BASE_URL.startsWith("http")) return env.NEXT_PUBLIC_API_BASE_URL;

  return new URL(env.NEXT_PUBLIC_API_BASE_URL, env.NEXT_PUBLIC_SITE_URL).href.replace(/\/$/, "");
};
