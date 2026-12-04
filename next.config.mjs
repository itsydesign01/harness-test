/** @type {import('next').NextConfig} */
const nextConfig = {
  // 성능 최적화 설정
  reactStrictMode: true,
  compress: true,

  // React Compiler — 컴포넌트·훅을 분석해 메모이제이션을 자동으로 삽입한다.
  // Next 16에서 stable 플래그이며 기본값은 꺼짐이다(켜는 것이 명시적 선택).
  // 이걸 켜면 useMemo/useCallback/React.memo를 손으로 넣을 이유가 대부분 사라진다.
  //
  // ⚠️ 컴파일러는 React 규칙을 어긴 컴포넌트를 **조용히 건너뛴다**(최적화만 포기하고 빌드는 통과).
  //    그래서 eslint.config.mjs의 react-hooks 규칙(set-state-in-effect·refs 등)이 실질적인 방어선이다.
  reactCompiler: true,

  // Standalone 모드: 배포 시 필요한 최소 파일만 .next/standalone에 생성.
  // `next start`(pnpm start)와 함께 쓸 수 없으므로 기본값은 비활성이며, Docker 등
  // 최소 산출물 배포에서만 NEXT_OUTPUT=standalone 으로 켠다.
  // (켠 경우 실행은 `node .next/standalone/server.js`, public/ 과 .next/static 은 별도 복사)
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,

  // basePath 설정 (환경 변수로 관리, 기본값: 루트)
  // 예: NEXT_PUBLIC_BASE_PATH=/app → https://domain.com/app 에서 서비스
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "",

  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 31536000, // 이미지 캐싱 시간 (1년) - 첫 최적화 후 재사용
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    localPatterns: [
      {
        pathname: "/**",
        search: "",
      },
    ],
    remotePatterns: [],
  },

  // Turbopack(Next 16 기본 번들러) — SVG를 React 컴포넌트로 변환한다.
  // (Next 14의 webpack() SVGR 설정을 turbopack.rules로 이관)
  turbopack: {
    // 상위 디렉토리의 다른 lockfile을 워크스페이스 루트로 오인하지 않도록 명시.
    root: import.meta.dirname,
    rules: {
      "*.svg": {
        loaders: [
          {
            loader: "@svgr/webpack",
            options: {
              svgo: false,
              typescript: true,
              // 모든 props(className 포함)를 SVG 컴포넌트에 전달
              expandProps: "end",
            },
          },
        ],
        as: "*.js",
      },
    },
  },

  // App Router 최적화 설정
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
    // 패키지 임포트 최적화
    optimizePackageImports: ["zustand", "@itandsy/design-system"],
    // React Compiler를 Babel이 아니라 Turbopack 내장 Rust 포트로 돌린다(Next 16.3+).
    // Babel 경유는 dev·build 컴파일 시간을 눈에 띄게 늘리는데, 이 옵션을 켜면
    // babel-plugin-react-compiler 설치 자체가 불필요하고 변환이 네이티브로 처리된다.
    // 아직 experimental이므로, 컴파일러 관련 이상이 보이면 이 줄만 지워 Babel 경로로 되돌린다
    // (그때는 `pnpm add -D babel-plugin-react-compiler`가 필요하다). webpack에서는 에러가 난다.
    turbopackRustReactCompiler: true,
  },

  // 전 경로 공통 보안 헤더
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // HSTS는 HTTPS 응답에서만 적용된다(HTTP 오리진에서는 브라우저가 무시).
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          // script-src/style-src까지 제한하려면 nonce 주입이 필요하므로, 기본값은
          // 앱 동작을 깨지 않으면서 효과가 확실한 지시자만 활성화한다.
          // 프로젝트 요구에 맞춰 default-src·script-src·connect-src를 추가할 것.
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
          },
        ],
      },
    ];
  },

  // API 프록시 설정 (개발 환경 CORS 우회용)
  // NEXT_PUBLIC_API_PROXY_TARGET 환경 변수 설정 시 활성화됩니다.
  // 예: NEXT_PUBLIC_API_PROXY_TARGET=http://localhost:8080
  async rewrites() {
    const proxyTarget = process.env.NEXT_PUBLIC_API_PROXY_TARGET;

    if (!proxyTarget) return [];

    return [
      {
        source: "/api/:path*",
        destination: `${proxyTarget}/api/:path*`,
        basePath: false,
      },
    ];
  },

  async redirects() {
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

    // basePath가 있을 때만 리다이렉트 설정
    if (basePath) {
      return [
        {
          source: "/auth/callback",
          destination: `${basePath}/auth/callback`,
          basePath: false,
          permanent: false,
        },
      ];
    }

    // 상용 서버 (basePath 없음) - 리다이렉트 불필요
    return [];
  },
};

export default nextConfig;
