/**
 * MSW 노드 서버 — 테스트 전용.
 *
 * 수명주기(listen/resetHandlers/close)는 vitest.setup.ts가 관리한다.
 * 애플리케이션 코드에서 이 모듈을 import하면 안 된다 (ESLint no-restricted-imports가 차단한다).
 */
import { setupServer } from "msw/node";

import { handlers } from "./handlers";

export const server = setupServer(...handlers);
