/**
 * Vitest 전역 셋업 — 모든 테스트 파일 이전에 1회 실행된다.
 *
 * 1. jest-dom 매처(`toBeInTheDocument` 등)를 vitest의 expect에 등록
 * 2. MSW 서버 수명주기 관리 (핸들러는 src/mocks/handlers.ts가 정본)
 * 3. 테스트 간 DOM 정리
 */
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";

import "@testing-library/jest-dom/vitest";
import { server } from "@/mocks/node";

// onUnhandledRequest: "error" — 핸들러가 없는 요청은 테스트를 실패시킨다.
// "warn"으로 두면 목킹 누락이 콘솔 경고로 묻혀 통과해 버린다.
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));

afterEach(() => {
  cleanup();
  // 개별 테스트가 server.use()로 덮어쓴 핸들러를 기본값으로 되돌린다.
  server.resetHandlers();
});

afterAll(() => server.close());
