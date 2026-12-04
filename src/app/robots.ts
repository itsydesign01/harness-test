import type { MetadataRoute } from "next";

import { env } from "@/shared/config";
import { ROUTES } from "@/shared/constants";

/**
 * robots.txt 생성 — `/robots.txt`로 서빙된다.
 *
 * 기본은 전체 허용에서 API·인증 경로만 제외한 형태다.
 * 스테이징처럼 색인되면 안 되는 환경은 `NEXT_PUBLIC_SITE_URL`로 분기해 `disallow: "/"`로 바꾼다.
 */
const robots = (): MetadataRoute.Robots => {
  const baseUrl = env.NEXT_PUBLIC_SITE_URL;

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // /api: 크롤링 가치가 없다. /login·/signup: 인증 경로라 색인되면 중복 콘텐츠가 된다.
      // disallow는 도메인 루트 기준 경로라 baseUrl은 붙이지 않지만, basePath 배포에서는
      // 실제 서빙 경로가 `${basePath}${path}`이므로 basePath는 붙여야 매칭된다.
      disallow: [
        `${env.NEXT_PUBLIC_BASE_PATH}/api/`,
        `${env.NEXT_PUBLIC_BASE_PATH}${ROUTES.AUTH.LOGIN}`,
        `${env.NEXT_PUBLIC_BASE_PATH}${ROUTES.AUTH.SIGNUP}`,
      ],
    },
    sitemap: `${baseUrl}${env.NEXT_PUBLIC_BASE_PATH}/sitemap.xml`,
  };
};

export default robots;
