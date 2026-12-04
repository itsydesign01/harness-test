# Next.js 16 Boilerplate

새 프로젝트를 빠르게 시작하기 위한 Next.js 16 보일러플레이트입니다.
`@itandsy/design-system`(Tailwind v4 기반 디자인 시스템)에 맞춰 구성되어 있습니다.

## 기술 스택

| 카테고리        | 기술                                                    | 패키지                   |
| --------------- | ------------------------------------------------------- | ------------------------ |
| 프레임워크      | Next.js (App Router)                                    | `next`                   |
| 런타임          | React                                                   | `react`                  |
| 런타임          | React DOM                                               | `react-dom`              |
| 번들러          | Turbopack (Next 16 기본)                                | -                        |
| 컴파일러        | React Compiler (Turbopack Rust 포트)                    | -                        |
| 언어            | TypeScript (Strict)                                     | `typescript`             |
| 스타일링        | Tailwind CSS (v4, CSS-first)                            | `tailwindcss`            |
| 디자인 시스템   | @itandsy/design-system                                  | `@itandsy/design-system` |
| 서버 상태       | TanStack React Query                                    | `@tanstack/react-query`  |
| 클라이언트 상태 | Zustand                                                 | `zustand`                |
| HTTP            | Axios                                                   | `axios`                  |
| 폼 관리         | React Hook Form                                         | `react-hook-form`        |
| 스키마 검증     | Zod (환경 변수·폼·쿠키 검증)                            | `zod`                    |
| 테스트 러너     | Vitest (jsdom)                                          | `vitest`                 |
| 테스트 유틸     | Testing Library (React)                                 | `@testing-library/react` |
| API 목킹        | MSW (테스트 + 개발)                                     | `msw`                    |
| 토스트          | @itandsy/design-system (`Toaster`/`toast`, 내부 sonner) | -                        |
| 린트            | ESLint 9 (flat config)                                  | `eslint`                 |
| 포맷            | Prettier                                                | `prettier`               |
| Git 훅          | Husky + lint-staged + commitlint                        | `husky`                  |

> 정확한 버전 범위는 [package.json](./package.json)이 정본이다. README·docs에는 의존성 버전을 적지 않는다 —
> Dependabot이 `package.json`만 갱신하므로 사본이 있으면 버전이 바뀌는 모든 PR이 문서 검사에서 떨어진다.
> `pnpm validate:docs`(검사 F)가 표의 패키지가 실재하는지, 버전 문자열이 다시 들어오지 않았는지,
> 다른 문서가 의존성 버전을 복사하지 않았는지 검사한다.

## 빠른 시작

`@itandsy/design-system`은 **GitHub Packages**(비공개)로 배포됩니다. 프로젝트 루트 `.npmrc`에는
registry 라인만 두고(이미 커밋되어 있습니다), 인증 토큰은 **개인 `~/.npmrc`에만** 넣습니다
(`read:packages` 스코프 PAT 필요). 저장소의 `.npmrc`는 git에 추적되므로 토큰을 넣으면 커밋 시 유출됩니다.

```ini
# 프로젝트 .npmrc — registry 라인만 (커밋됨)
@itandsy:registry=https://npm.pkg.github.com
```

```bash
# 개인 ~/.npmrc — 토큰은 여기에만
echo "//npm.pkg.github.com/:_authToken=<본인 PAT>" >> ~/.npmrc
```

> CI는 `NODE_AUTH_TOKEN` 시크릿으로 같은 인증을 공급합니다.

```bash
# 1. 의존성 설치 (패키지 매니저: pnpm)
pnpm install
# ↳ 최초 설치 시 sharp·unrs-resolver 네이티브 빌드 승인이 필요할 수 있습니다.
#   이 저장소는 pnpm-workspace.yaml의 allowBuilds로 이미 허용해 두었습니다.

# 2. 환경 변수 설정
cp .env.example .env.local
# .env.local 파일을 열어 API URL 등을 수정

# 3. 개발 서버 실행 (Turbopack)
pnpm dev
```

개발 서버: [http://localhost:3000](http://localhost:3000)

> **패키지 매니저는 pnpm**(`packageManager: pnpm@11.9.0`)을 사용합니다. `corepack enable`로
> 버전을 고정하면 좋습니다.

## 디자인 시스템(@itandsy/design-system) 연동

이 보일러플레이트는 DS를 **Tailwind v4 네이티브**로 통합합니다(별도 빌드 단계 없음).

- **스타일**: `src/app/globals.css`에서 `@layer` 선언 + DS 0.3.x 3-import로 불러옵니다 —
  `tailwindcss` → `theme.css`(토큰 `@theme` 등록 → `bg-primary-normal` 등 유틸 생성) →
  `styles.css`(런타임 변수 + 컴포넌트 스타일, `layer(itandsy)`로 격리). 순서 중요(theme.css는 tailwindcss 뒤, styles.css 앞).

  ```css
  @layer theme, base, components, itandsy, utilities;

  @import "tailwindcss";
  @import "@itandsy/design-system/theme.css";
  @import "@itandsy/design-system/styles.css" layer(itandsy);
  ```

  `styles.css`는 자체 완결 Tailwind 빌드라 베이스 유틸(`.flex-col` 등)까지 담고 있어서,
  `components` 뒤(DS 컴포넌트가 preflight에 밀리지 않음) · `utilities` 앞(앱의 `sm:`/`md:` 반응형이
  DS 베이스 유틸을 이김)인 `itandsy` 레이어로 격리합니다. 레이어 순서를 바꾸면 Turbopack 핫리로드가
  잡지 못하므로 dev 서버를 재시작해야 합니다.

- **글꼴**: DS의 `fonts.css`는 **불러오지 않습니다**. 글꼴은 `next/font/local`([src/app/fonts](src/app/fonts))만 쓰는데,
  DS `fonts.css`를 함께 import하면 동일한 Pretendard가 이중 등록돼 preload한 사본이 버려지고
  `font-display: swap` 로딩이 CLS(레이아웃 시프트)를 만들기 때문입니다. 대신 `globals.css`의 레이어 밖 `:root`에서
  `--font-sans`를 덮어써, DS가 참조하는 "Pretendard"를 `next/font` 사본으로 흡수합니다.
- **테마**: 최상위 `data-theme` 속성으로 라이트/다크가 전환됩니다(제로 런타임). SSR FOUC 방지를 위해
  루트 레이아웃 `<head>`에 `<ThemeScript />`를 두고, `customTokens` 부분 오버라이드가 필요하면
  `<ThemeProvider>`를 사용합니다([src/app/providers/Providers.tsx](src/app/providers/Providers.tsx)).
- **토스트**: DS의 `<Toaster />`를 앱 루트에 1회 마운트하고, `toast()`로 호출합니다.
- **컴포넌트**: `import { SolidPrimary, Dialog, TextField } from "@itandsy/design-system"`.

> 자세한 내용은 [디자인 시스템 가이드](./docs/09-libraries/optional/itandsy-design-system.md)와
> [Tailwind CSS 가이드](./docs/06-code-style/Tailwind-CSS-가이드.md)를 참고하세요.

## 환경 변수

`.env.example` 파일을 `.env.local`로 복사하여 사용합니다.

| 변수                           | 필수 | 설명                                             | 예시                              |
| ------------------------------ | ---- | ------------------------------------------------ | --------------------------------- |
| `NEXT_PUBLIC_API_BASE_URL`     | X    | API 서버 기본 URL (기본값 `/api/v1`)             | `http://localhost:8080/api/v1`    |
| `NEXT_PUBLIC_SITE_URL`         | X    | 정본 사이트 URL (기본값 `http://localhost:3000`) | `https://app.example.com`         |
| `NEXT_PUBLIC_BASE_PATH`        | X    | basePath (서브 경로 배포 시)                     | `/app`                            |
| `NEXT_PUBLIC_API_PROXY_TARGET` | X    | 개발 환경 CORS 프록시 대상                       | `http://localhost:8080`           |
| `NEXT_PUBLIC_API_MOCKING`      | X    | MSW 브라우저 목킹 (기본값 `disabled`)            | `enabled`                         |
| `API_INTERNAL_BASE_URL`        | X    | 서버 전용 API 절대 URL (`serverFetch`용)         | `http://api.internal:8080/api/v1` |

모든 변수는 [src/shared/config/env.ts](./src/shared/config/env.ts)의 Zod 스키마가 검증합니다.
애플리케이션 코드는 `process.env`를 직접 읽지 않고 `env.<KEY>`를 참조합니다.

검증 정책은 **"미설정은 통과, 형식 오류는 차단"** 입니다. 값이 없으면 위 표의 기본값으로
대체되고(`.env.local` 없는 새 클론에서도 빌드가 통과합니다), 값이 있는데 형식이 틀리면
개발에서는 경고 후 기본값, **프로덕션에서는 빌드가 실패**합니다.

`NEXT_PUBLIC_SITE_URL`은 배포 시 반드시 실제 도메인으로 바꾸세요. 미설정이면 OG 태그와
`sitemap.xml`의 링크가 `localhost`로 나갑니다.

서버 전용 변수(`API_INTERNAL_BASE_URL`)는 [server-env.ts](./src/shared/config/server-env.ts)에
분리돼 있고 `server-only`로 클라이언트 번들 유입을 컴파일 타임에 차단합니다.

## 인증 프록시 기본 동작

[src/proxy.ts](./src/proxy.ts)는 **인증이 켜진 상태가 기본값**입니다.
`webAccessToken` 쿠키가 없으면 공개 경로(`/login`, `/signup`, `/auth`)를 제외한 모든 요청이
`/login?redirect=<원래경로>`로 리다이렉트됩니다. 따라서 클론 직후 `pnpm dev`로 `/`에 접속하면
홈이 아니라 로그인 화면이 뜨는 것이 정상입니다.

인증이 필요 없는 프로젝트라면 `proxy.ts`의 `PUBLIC_PATHS`를 넓히거나 `proxy` 함수가 곧바로
`NextResponse.next()`를 반환하도록 수정하세요. 쿠키 이름은 [auth.constant.ts](./src/shared/constants/auth.constant.ts)의
`AUTH_COOKIE_KEYS`가 정본이라 그 한 곳만 바꾸면 프록시·axios·server-fetch가 함께 따라옵니다.

## 프로젝트 구조

FSD(Feature-Sliced Design) Lite 아키텍처를 사용합니다.

```
src/
├── app/                    # Next.js App Router (페이지, 레이아웃)
│   ├── (auth)/login/       # 인증 페이지
│   ├── api/health/         # Route Handler 예제 — 헬스 체크 (Docker HEALTHCHECK가 호출)
│   ├── fonts/              # next/font/local (PretendardVariable.woff2, index.ts)
│   ├── providers/          # React Provider 컴포넌트
│   ├── globals.css         # Tailwind v4 + DS 스타일 진입점
│   ├── layout.tsx          # 루트 레이아웃 (ThemeScript, Providers)
│   ├── page.tsx            # 홈 페이지
│   ├── error.tsx           # 에러 바운더리
│   ├── global-error.tsx    # 루트 레이아웃까지 대체하는 전역 에러 바운더리
│   ├── loading.tsx         # 로딩 UI
│   ├── not-found.tsx       # 404 페이지
│   ├── opengraph-image.tsx # 기본 OG 이미지 (next/og ImageResponse)
│   ├── robots.ts           # robots.txt 생성
│   └── sitemap.ts          # sitemap.xml 생성
├── layouts/                # 공통 레이아웃 컴포넌트 (현재 비어 있음)
├── entities/               # 엔티티 레이어 (비즈니스 모델, API, 쿼리)
│   └── user/               # 예제: 유저 엔티티
├── features/               # 기능 레이어 (사용자 액션)
│   └── auth/               # 예제: 인증 기능
├── shared/                 # 공유 레이어
│   ├── ui/                 # 공통 UI 컴포넌트 (CommonDialog, EmptyState, FieldErrorText)
│   ├── hooks/              # 커스텀 훅 (12개)
│   ├── utils/              # 유틸리티 함수 (11개)
│   ├── lib/                # 라이브러리 설정 (axios, react-query, server-fetch)
│   ├── stores/             # Zustand 전역 상태 (auth, ui)
│   ├── schemas/            # Zod 스키마 (폼 유효성 검사)
│   ├── types/              # 공통 타입 정의
│   ├── constants/          # 상수 (API 엔드포인트, 인증 계약, 라우트, 쿼리 키)
│   └── config/             # 설정 (테마, 환경 변수 스키마)
├── mocks/                  # MSW 목킹 인프라 (handlers, node, browser, MswProvider)
├── assets/                 # 정적 파일 (이미지, 폰트, 아이콘)
├── instrumentation.ts      # 서버 계측 훅 (에러 모니터링 SDK 연결 지점)
├── proxy.ts                # Next.js 16 인증 프록시 (구 middleware)
└── svg.d.ts                # SVGR 컴포넌트 import 타입 선언
```

> `src/mocks/`는 **레이어가 아니라 개발·테스트 인프라**입니다. shared·entities·features·layouts에서
> import하면 ESLint가 차단합니다(msw가 프로덕션 번들에 딸려 들어갑니다). 목킹 배선은
> app 레이어의 `Providers`에만 두고, 테스트는 예외로 허용됩니다.

> `favicon.ico`는 `src/app/`이 아니라 [public/favicon.ico](./public/favicon.ico)에 있습니다.
> `shared/ui` 컴포넌트의 Props 타입은 형제 `.type.ts`가 아니라
> [shared/types/common.type.ts](src/shared/types/common.type.ts)에 모여 있습니다.

### 레이어 의존성 규칙

```
app → layouts → features → entities → shared
```

상위 레이어는 하위 레이어만 참조 가능합니다. ESLint([eslint.config.mjs](eslint.config.mjs))로 강제됩니다.

## 웹뷰 환경 지원 (선택적)

이 보일러플레이트는 네이티브 앱 웹뷰 환경을 지원합니다.

`optional/webview/` 폴더에 웹뷰 지원을 위한 템플릿 파일들이 준비되어 있습니다.

**포함된 기능:**

- Android/iOS 브릿지 통합
- 웹뷰 토큰 관리 (자동 Authorization 헤더 추가)
- 401 에러 시 자동 토큰 갱신
- 외부 링크/소셜 채널/페이지 이동 처리
- 웹뷰 간 데이터 동기화 (BroadcastChannel)
- 카카오톡 공유 지원
- TypeScript 타입 정의 완비

상세한 사용 가이드는 [`optional/webview/README.md`](./optional/webview/README.md)를 참고하세요.

## 포함된 기능

### 커스텀 훅 (12개)

| 훅                   | 설명                                        |
| -------------------- | ------------------------------------------- |
| `useClickOutside`    | 요소 외부 클릭 감지 (드롭다운, 팝오버 닫기) |
| `useCopyToClipboard` | 클립보드 복사 + "복사됨" 피드백 상태        |
| `useDebounce`        | 값 디바운싱 (검색 입력 최적화)              |
| `useEventListener`   | 타입 안전한 이벤트 리스너 (자동 정리)       |
| `useFunnel`          | 퍼널/단계형 플로우 상태 관리                |
| `useInfiniteScroll`  | IntersectionObserver 무한 스크롤            |
| `useLocalStorage`    | localStorage 동기화 (SSR 안전, 크로스 탭)   |
| `useMediaQuery`      | 반응형 브레이크포인트 (xs/sm/md/lg)         |
| `useModalHistory`    | 모달 뒤로가기 히스토리 관리                 |
| `useScrollLock`      | 모달 배경 스크롤 방지                       |
| `useScrollRestore`   | 스크롤 위치 복원                            |
| `useToggle`          | boolean 토글 (모달, 비밀번호 표시 등)       |

### 유틸리티 함수 (11개)

| 유틸                     | 설명                                            |
| ------------------------ | ----------------------------------------------- |
| `clipboard.util`         | 클립보드 복사 (Clipboard API + fallback)        |
| `cookie.util`            | 클라이언트 쿠키 CRUD                            |
| `cookie-server.util`     | 서버 컴포넌트용 쿠키 (async, 별도 import 필요)  |
| `debounce-throttle.util` | 디바운스/쓰로틀 함수                            |
| `error.util`             | 에러 정규화 (AxiosError/Error/unknown 통일)     |
| `file.util`              | 파일 크기 포맷, 확장자 검증, 미리보기 URL       |
| `format.util`            | 날짜/숫자/전화번호/금액 포맷팅 (한국 형식)      |
| `storage.util`           | 타입 안전한 localStorage/sessionStorage 래퍼    |
| `type-guard.util`        | isNotNullish, isNonEmptyString, isNonEmptyArray |
| `url.util`               | 쿼리 스트링 빌드/파싱/업데이트                  |
| `validation.util`        | 이메일/전화번호/비밀번호/사업자번호 유효성 검사 |

> 클래스 병합 `cn`은 shared에 재구현하지 않고 `@itandsy/design-system`에서 import합니다
> (DS 토큰 그룹을 아는 twMerge 설정이 DS 쪽에 있습니다).

### Zustand 스토어

| 스토어         | 설명                                                                 |
| -------------- | -------------------------------------------------------------------- |
| `useAuthStore` | 인증 상태 (isAuthenticated 플래그). persist 미들웨어로 새로고침 유지 |
| `useUiStore`   | UI 상태 (사이드바, 글로벌 로딩). 새로고침 시 초기화                  |

### Axios 설정

- Bearer 토큰 자동 첨부 (Request Interceptor)
- 401 에러 시 자동 토큰 갱신 + 실패 요청 재시도 (Response Interceptor)
- 동시 401 요청 대기열 처리 (중복 갱신 방지)

### 타입 정의

- `ApiResponse<T>`, `ApiError` - API 응답 공통 타입
- `PaginatedResponse<T>`, `CursorPaginatedResponse<T>` - 페이지네이션
- `CommonDialogProps` - 다이얼로그 공통 props

## 테스트

Vitest + Testing Library(jsdom)로 단위·컴포넌트 테스트를 돌립니다. 네트워크는 **MSW가 경계에서 가로채므로 axios를 모듈 스텁하지 않습니다** — 인터셉터 자체가 검증 대상이라 스텁하면 검증하려던 코드를 우회하게 됩니다.

```bash
pnpm test              # 1회 실행 (CI가 쓰는 명령)
pnpm test:watch        # 변경 감지 재실행
pnpm test:coverage     # 커버리지 리포트 (coverage/ 에 생성, git 추적 제외)
```

| 항목      | 규칙                                                                            |
| --------- | ------------------------------------------------------------------------------- |
| 파일 위치 | 대상 파일과 같은 디렉토리의 `__tests__/` 폴더                                   |
| 파일명    | `ComponentName.test.tsx` / `hook-name.test.ts` (대상 파일명을 따라간다)         |
| 블록 문구 | `describe`/`it`을 **한국어**로 작성                                             |
| 검증 대상 | 클래스명·내부 구조가 아니라 **사용자가 보는 것**(역할·문구·상호작용)            |
| 설정      | [vitest.config.mts](./vitest.config.mts) · [vitest.setup.ts](./vitest.setup.ts) |

기준으로 삼을 예제가 네 개 있습니다.

- [axios.test.ts](./src/shared/lib/__tests__/axios.test.ts) — 401 토큰 갱신(동시 요청 대기열·재시도·실패 처리·외부 오리진 차단)
- [use-toggle.test.ts](./src/shared/hooks/__tests__/use-toggle.test.ts) — 훅
- [EmptyState.test.tsx](./src/shared/ui/__tests__/EmptyState.test.tsx) — 컴포넌트
- [user.query.test.tsx](./src/entities/user/__tests__/user.query.test.tsx) — TanStack Query 훅

테스트 파일은 파일명·export 형태 규칙에서 제외됩니다(ESLint 배열 마지막 블록). 레이어 의존성도 완화돼 `@/mocks`와 상위 레이어를 참조할 수 있습니다 — 테스트는 레이어 밖에서 대상을 검증하기 때문입니다.

## API 목킹 (MSW)

핸들러 정본은 [src/mocks/handlers.ts](./src/mocks/handlers.ts) 하나이고, 테스트와 개발이 그것을 공유합니다.

**테스트**에서는 항상 켜져 있습니다. [vitest.setup.ts](./vitest.setup.ts)가 수명주기를 관리하며 `onUnhandledRequest: "error"`라 **핸들러 없는 요청은 테스트를 실패시킵니다**(목킹 누락이 조용히 통과하지 않도록). 개별 테스트에서 오류 응답이 필요하면 `handlers.ts`를 고치지 말고 그 테스트에서만 `server.use(...)`로 덮어씁니다.

**개발**에서는 기본 꺼져 있습니다. 백엔드가 준비되기 전에 화면을 먼저 만들려면:

```bash
# .env.local
NEXT_PUBLIC_API_MOCKING=enabled
```

`MswProvider`가 워커를 켜고 준비될 때까지 하위 트리를 보류합니다. 꺼져 있으면 msw 코드는 동적 import 뒤에 있어 실제로 내려오지 않습니다. 핸들러가 없는 요청은 실제 서버로 통과시킵니다(`onUnhandledRequest: "bypass"`).

워커 스크립트([public/mockServiceWorker.js](./public/mockServiceWorker.js))는 msw postinstall이 자동으로 최신화합니다. 수동 생성은 `pnpm exec msw init public/ --save`.

## 서버 사이드 데이터 페칭

[axiosInstance](./src/shared/lib/axios.ts)는 **브라우저 전용**입니다. baseURL이 상대 경로일 수 있어 서버에서 호출하면 `ERR_INVALID_URL`이 나고, 토큰을 `document.cookie`에서만 읽어 Authorization 헤더가 빕니다.

Server Component·Route Handler에서는 [serverFetch](./src/shared/lib/server-fetch.ts)를 씁니다.

```tsx
// app/profile/page.tsx (Server Component)
import { serverFetch } from "@/shared/lib/server-fetch";
import type { User } from "@/entities/user";

export default async function ProfilePage() {
  const user = await serverFetch<User>("/auth/me");
  return <Profile user={user} />;
}
```

절대 URL 확정과 `await cookies()` 토큰 부착을 대신합니다. 401 자동 갱신은 **없습니다** — 서버에는 쿠키를 다시 굽거나 로그인으로 하드 내비게이션할 방법이 없어, 인증 리다이렉트는 [proxy.ts](./src/proxy.ts)가 요청 진입 시점에 처리합니다.

`server-only`를 import하므로 클라이언트 컴포넌트가 끌어오면 빌드가 실패합니다. 그래서 `@/shared/lib` 배럴에는 **의도적으로 제외**돼 있고 직접 경로로 import해야 합니다.

## 에러 모니터링

[src/instrumentation.ts](./src/instrumentation.ts)가 서버 오류의 수집 지점입니다. 지금은 구조화된 콘솔 로그만 남기며, Sentry 등을 붙일 때 `register()`와 `onRequestError()` 두 곳에 연결합니다(파일 상단 주석에 예시가 있습니다). 클라이언트 렌더 오류는 여기로 오지 않고 [global-error.tsx](./src/app/global-error.tsx)가 경계입니다.

## 코드 컨벤션

### 파일 네이밍

| 종류     | 규칙                               | 예시              |
| -------- | ---------------------------------- | ----------------- |
| 컴포넌트 | PascalCase                         | `UserProfile.tsx` |
| 훅       | kebab-case + `use-` 접두사         | `use-debounce.ts` |
| 유틸     | kebab-case + `.util.ts` 접미사     | `format.util.ts`  |
| 타입     | kebab-case + `.type.ts` 접미사     | `common.type.ts`  |
| 상수     | kebab-case + `.constant.ts` 접미사 | `api.constant.ts` |
| 스토어   | kebab-case + `.store.ts` 접미사    | `auth.store.ts`   |
| 스키마   | kebab-case + `.schema.ts` 접미사   | `auth.schema.ts`  |

### Import/Export 규칙

- **절대경로**(`@/...`)가 기본 (ESLint로 강제) - 같은 슬라이스/폴더 내부는 `./` 상대경로 허용, `../`는 전 레이어 금지
- **Import 순서 자동 정렬** (`simple-import-sort`)
- **컴포넌트**: 화살표 함수 + `export default`
- **훅/유틸/상수**: `named export`

### Path Alias

```typescript
import { useToggle } from "@/shared/hooks";
import { formatDate } from "@/shared/utils";
import { useAuthStore } from "@/shared/stores";
import { QueryProvider } from "@/shared/lib";
import { useMeQuery } from "@/entities/user";
import { useLoginMutation } from "@/features/auth";
```

| Alias          | 경로             |
| -------------- | ---------------- |
| `@/*`          | `src/*` (캐치올) |
| `@/app/*`      | `src/app/*`      |
| `@/layouts/*`  | `src/layouts/*`  |
| `@/features/*` | `src/features/*` |
| `@/entities/*` | `src/entities/*` |
| `@/shared/*`   | `src/shared/*`   |
| `@/assets/*`   | `src/assets/*`   |

## 테마 커스터마이징

DS는 primary를 바이올렛으로 리브랜딩했습니다. 이 보일러플레이트는
[src/shared/config/theme.ts](src/shared/config/theme.ts)의 `customThemeTokens`로 **DS 컴포넌트**의
primary를 주황(`#ff5e00`, Figma `Primary/Normal`)으로 런타임 오버라이드합니다(CSS 변수 주입 → 리렌더 없음).

```typescript
// DS 토큰 키(flat)로 지정 — CustomTokens.colors
export const customThemeTokens = {
  colors: {
    "primary-normal": "#ff5e00",
    "primary-strong": "#ff5e00",
    "primary-heavy": "#ff5e00",
  },
};
```

앱 코드에서 `bg-primary-normal`·`text-label-normal` 같은 **DS 토큰 유틸리티**는 DS 0.3.x의
`theme.css`(`@theme` 등록) 덕분에 별도 설정 없이 바로 쓸 수 있습니다([globals.css](src/app/globals.css) 참고).
이 유틸리티는 `var(--color-primary-normal)`을 참조하는 형태로 생성되고,
[layout.tsx](src/app/layout.tsx)가 위 브랜드 토큰을 SSR 시점에 `<html style={...}>` 인라인 CSS 변수로
주입합니다(FOUC 방지). 인라인 스타일이 `:root`보다 우선하고 커스텀 프로퍼티는 상속되므로,
**유틸리티도 별도 설정 없이 주황으로 해석됩니다** — 로컬 `@theme` 재정의는 필요하지 않습니다.

## 스크립트

| 명령어                     | 설명                                                                   |
| -------------------------- | ---------------------------------------------------------------------- |
| `pnpm dev`                 | 개발 서버 실행 (Turbopack, `-H 0.0.0.0`)                               |
| `pnpm build`               | 프로덕션 빌드                                                          |
| `pnpm start`               | 프로덕션 서버 실행                                                     |
| `pnpm lint`                | ESLint 검사 (`eslint .`)                                               |
| `pnpm lint:fix`            | ESLint 자동 수정                                                       |
| `pnpm format`              | Prettier 포맷팅                                                        |
| `pnpm format:check`        | Prettier 포맷팅 검사                                                   |
| `pnpm type-check`          | TypeScript 타입 체크 — `tsc --noEmit` + `type-check:optional`까지 함께 |
| `pnpm type-check:optional` | `optional/` 프로그램만 타입 체크 (`optional/tsconfig.json`)            |
| `pnpm test`                | 테스트 1회 실행 (Vitest, CI가 쓰는 명령)                               |
| `pnpm test:watch`          | 테스트 감시 모드                                                       |
| `pnpm test:coverage`       | 커버리지 리포트 생성 (`coverage/`)                                     |
| `pnpm validate:docs`       | 문서 ↔ 실물 드리프트 검사 (`scripts/validate-docs.mjs`)                |

## Git Hooks

커밋/푸시 시 자동으로 코드 품질 검사가 실행됩니다:

- **pre-commit**: ESLint 자동 수정 + Prettier 포맷팅 (staged 파일만)
- **commit-msg**: 커밋 메시지 타입 검사 (commitlint — 규칙 정본은 [.github/github_rules.md](./.github/github_rules.md), 기계 판정본은 [commitlint.config.mjs](./commitlint.config.mjs))
- **pre-push**: TypeScript 타입 체크

커밋 타입은 `feat`·`add`·`fix`·`bugfix`·`refactor`·`style`·`cleanup`·`remove`·`move`·`docs`·`chore`·`gitfix`·`test` 13종이며,
제목 끝 마침표는 금지입니다. 긴급 상황에서는 `git commit --no-verify`로 우회할 수 있습니다.

## Docker 배포

[Dockerfile](./Dockerfile)은 Next standalone 산출물(`.next/standalone`)을 담는 multi-stage 이미지입니다. standalone은 `NEXT_OUTPUT=standalone`일 때만 생성되므로([next.config.mjs](./next.config.mjs)) 빌드 인자로 넘겨야 합니다.

```bash
docker build \
  --secret id=ghcr_token,env=GHCR_TOKEN \
  --build-arg NEXT_OUTPUT=standalone \
  --build-arg NEXT_PUBLIC_API_BASE_URL=https://api.example.com/api/v1 \
  --build-arg NEXT_PUBLIC_SITE_URL=https://app.example.com \
  -t my-app .

docker run -p 3000:3000 my-app
```

주의할 점이 셋 있습니다.

- **`NEXT_PUBLIC_*`는 빌드 타임에 번들로 인라인**됩니다. 런타임 환경변수로 바꿀 수 없으므로 환경별로 이미지를 따로 빌드해야 합니다.
- `@itandsy/design-system`은 GitHub Packages 비공개 패키지입니다. 정본 인증 경로는 패키지 설정에서 저장소에 Read 권한을 주는 것이고, 그게 어려울 때만 `read:packages` 토큰을 BuildKit secret(`ghcr_token`)으로 넘깁니다.
- `HEALTHCHECK`는 [/api/health](./src/app/api/health/route.ts)를 호출합니다. 프로세스 생존만 확인하며 DB·외부 API 상태는 넣지 않습니다(의존 서비스가 흔들릴 때 멀쩡한 컨테이너까지 재시작되는 것을 막기 위해).

CI/배포 워크플로우는 [ci.yml](./.github/workflows/ci.yml)(lint · type-check · format · test · validate:docs · build)과 [deploy.yaml](./.github/workflows/deploy.yaml)에 있습니다. PR 코드 리뷰는 [claude-review.yml](./.github/workflows/claude-review.yml)이 `anthropics/claude-code-action@v1`로 자동 수행합니다 (저장소 Secret `CLAUDE_CODE_OAUTH_TOKEN`과 [Claude GitHub App](https://github.com/apps/claude) 설치가 모두 필요 — 앱이 빠지면 OIDC 토큰 교환이 401로 실패합니다). 의존성 갱신은 [dependabot.yml](./.github/dependabot.yml)이 매주 월요일 기본 브랜치(`dev`)를 base로 **패치·마이너만** PR로 올립니다. 메이저는 npm·github-actions 양쪽 모두 `ignore`라 사람이 시점을 정해 마이그레이션합니다.

## 상세 문서

더 자세한 코드 컨벤션 및 가이드는 [`docs/`](./docs/00-README.md)를 참고하세요.

이 보일러플레이트를 이미 복사해 쓰고 있다면 [CHANGELOG](./CHANGELOG.md)를 먼저 확인하세요 — 파생 프로젝트가 직접 손봐야 하는 변경을 따로 모아 두었습니다.

| 문서                                                                                  | 내용                                          |
| ------------------------------------------------------------------------------------- | --------------------------------------------- |
| [온보딩 가이드](./docs/01-onboarding/신입-개발자-가이드.md)                           | 처음 시작하는 분들을 위한 가이드              |
| [팀원 환경 설정](./docs/01-onboarding/팀원-환경-설정.md)                              | 개인 계정·로컬 도구 셋업 + Claude Code 하네스 |
| [디자인 시스템 가이드](./docs/09-libraries/optional/itandsy-design-system.md)         | @itandsy/design-system 사용법                 |
| [Tailwind CSS 가이드](./docs/06-code-style/Tailwind-CSS-가이드.md)                    | Tailwind v4 + DS 토큰 패턴                    |
| [폴더 구조](./docs/02-architecture/폴더-구조.md)                                      | 전체 디렉토리 구조 설명                       |
| [네이밍 규칙](./docs/03-naming-conventions/네이밍-규칙-총정리.md)                     | 모든 네이밍 규칙 한눈에                       |
| [Server vs Client Component](./docs/07-nextjs-specific/Server-vs-Client-Component.md) | 렌더링 전략                                   |
| [테스트 가이드](./docs/14-testing/테스트-가이드.md)                                   | Vitest + Testing Library + MSW 작성 규칙      |
| [환경 변수 관리](./docs/07-nextjs-specific/환경-변수.md)                              | Zod 스키마 검증, 서버/클라이언트 분리         |
| [웹뷰 설정 가이드](./optional/webview/README.md)                                      | 웹뷰 환경 설정 방법                           |

## 새 프로젝트 시작 시 체크리스트

1. 개인 `~/.npmrc`에 GitHub Packages 토큰 설정 후 `pnpm install`
2. `package.json`의 `name` 변경
3. `src/app/layout.tsx`의 `metadata` (title, description) 변경
4. `.env.example` → `.env.local` 복사 후 환경 변수 설정
5. `src/shared/config/theme.ts`에서 브랜드 색상(primary) 변경
6. `src/shared/constants/api.constant.ts`에서 API 엔드포인트 수정
7. `src/shared/constants/routes.constant.ts`에서 라우트 경로 수정
8. `src/shared/constants/query-keys.constant.ts`에서 쿼리 키 수정
9. `src/shared/constants/auth.constant.ts`에서 쿠키 이름 수정 (프록시·axios·server-fetch가 함께 읽는 정본)
10. `.env.local`의 `NEXT_PUBLIC_SITE_URL`을 실제 도메인으로 설정 (OG·canonical·sitemap이 사용)
11. `src/app/opengraph-image.tsx`의 문구를 서비스에 맞게 교체
12. `src/app/sitemap.ts`·`src/app/robots.ts`에 공개 경로 반영 (인증 경로는 넣지 않는다)
13. `.github/CODEOWNERS`의 `@itandsy/CHANGE-ME`를 실제 팀·개인 핸들로 교체
14. `.github/workflows/deploy.yaml`의 `CHANGE-ME` 4곳(이미지명·API URL·사이트 URL) 교체
15. `src/mocks/handlers.ts`를 실제 API 계약에 맞게 교체
