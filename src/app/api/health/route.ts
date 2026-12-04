import { NextResponse } from "next/server";

/**
 * 헬스 체크 엔드포인트 — 컨테이너 오케스트레이터·로드밸런서가 살아있음을 확인하는 경로.
 *
 * Dockerfile의 HEALTHCHECK와 배포 환경의 readiness probe가 이 경로를 찌른다.
 * 인증 프록시(proxy.ts)의 matcher가 `/api`를 제외하므로 토큰 없이 접근된다.
 *
 * ⚠️ 여기에 DB·외부 API 상태를 넣지 않는다. 의존 서비스가 잠깐 흔들릴 때
 *    멀쩡한 앱 컨테이너까지 재시작되는 원인이 된다. 프로세스 생존만 알린다.
 */

// 정적 최적화 대상이 되면 빌드 시점 응답이 캐시되어 헬스 체크 의미가 사라진다.
export const dynamic = "force-dynamic";

export const GET = () => {
  return NextResponse.json({
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
};
