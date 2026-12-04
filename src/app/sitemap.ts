import type { MetadataRoute } from "next";

import { env } from "@/shared/config";
import { ROUTES } from "@/shared/constants";

/**
 * sitemap.xml 생성 — `/sitemap.xml`로 서빙된다.
 *
 * 정적 경로는 ROUTES 상수에서 가져온다(경로가 바뀌면 사이트맵도 함께 따라간다).
 * 동적 경로(게시글 상세 등)를 추가할 때는 이 함수를 async로 바꿔 목록을 조회한 뒤 이어붙인다.
 *
 * ⚠️ 인증 경로(`ROUTES.AUTH.*`)는 넣지 않는다. 크롤러가 리다이렉트만 받아가고,
 *    [robots.ts](./robots.ts)가 같은 경로를 disallow하므로 사이트맵이 차단된 URL을
 *    광고하는 모순이 된다(Search Console이 "Sitemap contains URLs blocked by robots.txt"로 경고).
 */
const sitemap = (): MetadataRoute.Sitemap => {
  const baseUrl = env.NEXT_PUBLIC_SITE_URL;
  const lastModified = new Date();

  return [
    {
      url: `${baseUrl}${env.NEXT_PUBLIC_BASE_PATH}${ROUTES.MAIN.HOME}`,
      lastModified,
      changeFrequency: "daily",
      priority: 1,
    },
    // 공개 페이지를 여기에 추가한다 (인증 경로는 위 ⚠️ 참고).
    // {
    //   url: `${baseUrl}${env.NEXT_PUBLIC_BASE_PATH}${ROUTES.COMMUNITY.LIST}`,
    //   lastModified,
    //   changeFrequency: "daily",
    //   priority: 0.8,
    // },
  ];
};

export default sitemap;
