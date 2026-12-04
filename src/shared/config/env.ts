/**
 * 클라이언트 환경 변수 스키마 (Zod)
 *
 * `process.env`를 코드 곳곳에서 직접 읽으면 오타난 변수명이 빌드를 통과해 런타임까지 간다.
 * 이 모듈이 진입점 한 곳에서 형태를 검증하고, 나머지는 `env.<KEY>`만 참조한다.
 *
 * ## 두 가지 제약
 * 1. **NEXT_PUBLIC_* 는 빌드 타임에 문자열로 인라인된다.** `process.env[key]`처럼 동적으로
 *    인덱싱하면 치환이 일어나지 않으므로 반드시 리터럴로 나열해야 한다.
 * 2. **미설정은 통과, 형식 오류는 차단.** 이 모듈은 api.constant → axios 경로로 거의 모든
 *    페이지에 딸려 들어간다. 값이 없다고 최상단에서 throw하면 `.env.local` 없는 새 클론에서
 *    정적 프리렌더가 통째로 실패한다. 그래서 미설정은 기본값으로 대체하고, **값이 있는데
 *    형식이 틀린 경우만** 프로덕션에서 실패시킨다.
 *
 * 서버 전용 변수는 이 파일이 아니라 [server-env.ts](./server-env.ts)에 있다 (클라이언트 번들 격리).
 */

import { z } from "zod";

/**
 * 빈 문자열(`FOO=`)을 "미설정"으로 취급한다.
 * `.env` 파일에서 값을 비워두는 것이 흔한데, 그대로 두면 `.default()`가 적용되지 않는다.
 * server-env.ts도 같은 규칙을 쓰므로 여기서 export한다.
 */
export const emptyAsUndefined = (value: unknown) => (value === "" ? undefined : value);

const clientEnvSchema = z.object({
  /** API 베이스 URL — 절대 URL(`https://…`)과 절대 경로(`/api/v1`) 모두 허용 */
  NEXT_PUBLIC_API_BASE_URL: z.preprocess(emptyAsUndefined, z.string().min(1).default("/api/v1")),
  /** basePath 배포 경로 — 루트 배포면 빈 문자열 */
  NEXT_PUBLIC_BASE_PATH: z.preprocess(emptyAsUndefined, z.string().default("")),
  /** 사이트 정본 URL — metadataBase·sitemap·robots가 절대 URL을 만들 때 쓴다 */
  NEXT_PUBLIC_SITE_URL: z.preprocess(emptyAsUndefined, z.url().default("http://localhost:3000")),
  /** 개발 CORS 우회용 프록시 대상 (next.config.mjs의 rewrites가 소비) */
  NEXT_PUBLIC_API_PROXY_TARGET: z.preprocess(emptyAsUndefined, z.url().optional()),
  /** MSW 브라우저 목킹 스위치 — "enabled"일 때만 워커를 켠다 */
  NEXT_PUBLIC_API_MOCKING: z.preprocess(emptyAsUndefined, z.enum(["enabled", "disabled"]).default("disabled")),
});

export type ClientEnv = z.infer<typeof clientEnvSchema>;

const parsed = clientEnvSchema.safeParse({
  NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
  NEXT_PUBLIC_BASE_PATH: process.env.NEXT_PUBLIC_BASE_PATH,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_API_PROXY_TARGET: process.env.NEXT_PUBLIC_API_PROXY_TARGET,
  NEXT_PUBLIC_API_MOCKING: process.env.NEXT_PUBLIC_API_MOCKING,
});

if (!parsed.success) {
  // path 원소는 PropertyKey라 join이 심볼에서 throw할 수 있다 — String()으로 명시 변환한다.
  const detail = parsed.error.issues
    .map((issue) => `  - ${issue.path.map(String).join(".")}: ${issue.message}`)
    .join("\n");

  if (process.env.NODE_ENV === "production") {
    throw new Error(`환경 변수 검증에 실패했습니다.\n${detail}`);
  }
  console.error(`[env] 환경 변수 형식이 올바르지 않아 기본값으로 대체합니다.\n${detail}`);
}

/** 검증된 클라이언트 환경 변수 — 애플리케이션 코드는 process.env 대신 이 객체를 읽는다. */
export const env: ClientEnv = parsed.success ? parsed.data : clientEnvSchema.parse({});
