/**
 * Next.js 계측 훅 (Instrumentation)
 *
 * 서버 런타임이 부팅될 때 `register()`가 1회 실행되고, 서버에서 처리되지 않은 오류가
 * 발생하면 `onRequestError()`가 호출된다. **에러 모니터링 SDK를 붙이는 정본 위치**다.
 *
 * 지금은 서버 콘솔에 구조화된 로그만 남긴다. Sentry 등을 도입하면 아래 두 지점에 연결한다:
 *
 * ```ts
 * export const register = async () => {
 *   if (process.env.NEXT_RUNTIME === "nodejs") {
 *     await import("./sentry.server.config");
 *   }
 * };
 *
 * export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
 *   const { captureRequestError } = await import("@sentry/nextjs");
 *   captureRequestError(error, request, context);
 * };
 * ```
 *
 * 클라이언트 렌더 오류는 여기로 오지 않는다. [global-error.tsx](./app/global-error.tsx)가 그쪽 경계다.
 */
import type { Instrumentation } from "next";

export const register = async () => {
  // 부팅 시 1회 실행. 런타임(nodejs/edge)마다 호출되므로 SDK 초기화는 런타임을 분기해서 넣는다.
};

export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {
  console.error("[instrumentation] 서버 요청 처리 중 오류", {
    message: error instanceof Error ? error.message : String(error),
    path: request.path,
    method: request.method,
    routerKind: context.routerKind,
    routePath: context.routePath,
    renderSource: context.renderSource,
  });
};
