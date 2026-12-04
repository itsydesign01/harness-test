"use client";

import { type ReactNode, useEffect, useState } from "react";

import { env } from "@/shared/config/env";

/**
 * 개발 중 API 목킹 스위치.
 *
 * 목킹이 꺼져 있으면 아래 동적 import가 실행되지 않아 msw 코드가 실제로 내려오지 않는다.
 */
const isMockingEnabled = env.NEXT_PUBLIC_API_MOCKING === "enabled";

interface MswProviderProps {
  children: ReactNode;
}

/**
 * MSW 브라우저 워커를 켜고 준비될 때까지 하위 트리를 보류한다.
 *
 * 워커가 준비되기 전에 자식이 요청을 보내면 그 요청만 목킹을 비껴가므로,
 * 목킹이 켜진 동안에는 start() 완료 전까지 렌더를 미룬다.
 * 꺼져 있으면 첫 렌더부터 children을 그대로 통과시켜 SSR 출력과 어긋나지 않는다.
 */
export const MswProvider = ({ children }: MswProviderProps) => {
  const [isReady, setIsReady] = useState(!isMockingEnabled);

  useEffect(() => {
    if (!isMockingEnabled) return;

    let cancelled = false;
    let startedWorker: (typeof import("./browser"))["worker"] | undefined;

    void (async () => {
      try {
        const { worker } = await import("./browser");
        // StrictMode 이중 마운트 — 취소된 인스턴스는 워커를 아예 시작하지 않는다.
        if (cancelled) return;
        await worker.start({
          // 핸들러가 없는 요청은 실제 서버로 흘려보낸다 — 일부만 목킹하는 개발 중 상황이 기본이다.
          onUnhandledRequest: "bypass",
          // basePath 배포(NEXT_PUBLIC_BASE_PATH=/app)에서는 워커 스크립트도 그 경로 아래로 서빙된다.
          serviceWorker: { url: `${env.NEXT_PUBLIC_BASE_PATH}/mockServiceWorker.js` },
        });
        startedWorker = worker;
      } catch (error) {
        // 워커 시작 실패(mockServiceWorker.js 미생성 등)로 앱을 막지 않는다 —
        // 핸들러 미스를 실제 서버로 흘려보내는 bypass 방침과 같은 fail-open.
        console.error("[msw] 워커 시작에 실패해 목킹 없이 계속합니다:", error);
      }

      if (cancelled) {
        startedWorker?.stop();
        return;
      }
      setIsReady(true);
    })();

    return () => {
      cancelled = true;
      startedWorker?.stop();
    };
  }, []);

  if (!isReady) return null;

  return <>{children}</>;
};
