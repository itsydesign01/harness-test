/**
 * MSW 브라우저 워커 — 개발 중 목킹 전용.
 *
 * `NEXT_PUBLIC_API_MOCKING=enabled`일 때만 MswProvider가 이 모듈을 동적 import한다.
 * 정적 import를 쓰면 목킹이 꺼져 있어도 msw가 클라이언트 번들에 들어간다.
 *
 * 워커 스크립트는 public/mockServiceWorker.js이며 `pnpm exec msw init public/ --save`로 생성한다.
 * msw를 올릴 때 postinstall이 이 사본을 최신 버전으로 갱신한다.
 */
import { setupWorker } from "msw/browser";

import { handlers } from "./handlers";

export const worker = setupWorker(...handlers);
