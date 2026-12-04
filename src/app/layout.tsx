import { ThemeScript } from "@itandsy/design-system";
import type { Metadata } from "next";

import { customThemeTokens, env, THEME_STORAGE_KEY } from "@/shared/config";
import { APP_DESCRIPTION, APP_NAME } from "@/shared/constants";

import { pretendard } from "@/app/fonts";
import { Providers } from "@/app/providers/Providers";

import "@/app/globals.css";

/** 정본 사이트 URL (basePath 포함) — canonical·OG·sitemap이 같은 값을 쓴다. */
const SITE_URL = `${env.NEXT_PUBLIC_SITE_URL}${env.NEXT_PUBLIC_BASE_PATH}`;

export const metadata: Metadata = {
  // metadataBase가 없으면 OG 이미지·canonical의 상대 경로가 절대 URL로 확장되지 않는다.
  metadataBase: new URL(SITE_URL),
  title: {
    default: APP_NAME,
    // 하위 페이지가 title에 문자열만 주면 "페이지명 | My App"으로 완성된다.
    template: `%s | ${APP_NAME}`,
  },
  description: APP_DESCRIPTION,
  applicationName: APP_NAME,
  alternates: { canonical: SITE_URL },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: APP_NAME,
    title: APP_NAME,
    description: APP_DESCRIPTION,
    url: SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: APP_NAME,
    description: APP_DESCRIPTION,
  },
  robots: { index: true, follow: true },
  icons: { icon: "/favicon.ico" },
};

// 커스텀 브랜드 토큰(primary 등)을 서버 렌더 <html>에 인라인 CSS 변수로 미리 주입한다.
// ThemeProvider는 이 값을 하이드레이션 후 useEffect로 넣는데, 그 시차 동안 첫 페인트에
// DS 기본색이 잠깐 보이는 FOUC이 생긴다. SSR 시점에 동일한 변수를 심어 깜빡임을 제거한다.
// (DS의 ThemeProvider가 colors 토큰을 `--color-<key>`로 변환하는 규칙과 동일)
const brandVars = Object.fromEntries(
  Object.entries(customThemeTokens.colors).map(([key, value]) => [`--color-${key}`, value])
) as React.CSSProperties;

const RootLayout = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  return (
    <html lang="ko" className={pretendard.variable} style={brandVars} suppressHydrationWarning>
      <head>
        {/* FOUC(테마 깜빡임) 방지 — 하이드레이션 전에 data-theme을 설정한다.
            storageKey는 ThemeProvider와 같은 값이어야 한다.
            베이스 토큰 CSS 변수는 globals.css가 layer(itandsy)로 격리해 import한 @itandsy/design-system/styles.css가 전량 출력한다. */}
        <ThemeScript storageKey={THEME_STORAGE_KEY} />
      </head>
      <body>
        <Providers>
          <main>{children}</main>
        </Providers>
      </body>
    </html>
  );
};

export default RootLayout;
