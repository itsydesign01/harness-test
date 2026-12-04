# 변경 이력 (CHANGELOG)

이 저장소는 npm 패키지가 아니라 **복사해서 시작하는 보일러플레이트**다. 이미 복사해 간 프로젝트는 여기 적힌 변경을 자동으로 받지 못하므로, 각 회차의 **파생 프로젝트 조치 필요** 절을 먼저 읽고 필요한 것만 직접 반영한다.

형식은 [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/)를 따르되, 배포 버전이 없으므로 **날짜 + 감사 회차**를 릴리스 단위로 쓴다.

---

## [Unreleased]

### 파생 프로젝트 조치 필요

**React Compiler 활성화** — `next.config.mjs`에 `reactCompiler: true`와 `experimental.turbopackRustReactCompiler: true`를 넣었다. 후자는 Babel 대신 Turbopack 내장 Rust 포트로 변환해 컴파일 시간 페널티를 줄이며(`babel-plugin-react-compiler` 설치 불필요), **Next 16.3 이상 + Turbopack에서만** 동작한다(webpack이면 에러). 파생 프로젝트가 받으려면 Next 버전을 확인하고 두 줄을 복사한다. 도입 후에는 **`useMemo`/`useCallback`/`React.memo`를 손으로 넣지 않는 것이 규약**이다 — 기존 코드의 수동 메모이제이션은 당장 제거하지 않아도 동작하지만, 손대는 김에 걷어내면 의존성 배열이 낡을 위험이 사라진다. 컴파일러는 React 규칙을 어긴 컴포넌트를 조용히 건너뛰므로 `react-hooks/set-state-in-effect`·`react-hooks/refs` 경고를 무시하지 말 것. Rust 포트는 experimental이라, 이상이 보이면 그 줄만 지우고 `pnpm add -D babel-plugin-react-compiler`로 Babel 경로를 쓴다.

**테스트 인프라 도입 (Vitest + Testing Library + MSW)** — 이제 보일러플레이트에 테스트가 포함된다. 파생 프로젝트가 받으려면 devDependencies(`vitest`·`@vitejs/plugin-react`·`jsdom`·`@testing-library/{react,jest-dom,user-event}`·`@vitest/coverage-v8`·`msw`)와 `vitest.config.mts`·`vitest.setup.ts`·`src/mocks/`를 함께 가져오고, `package.json`에 `test`·`test:watch`·`test:coverage` 스크립트를 추가한다. `pnpm-workspace.yaml`의 `allowBuilds`에 `msw: true`가 필요하고(postinstall이 `public/mockServiceWorker.js`를 최신화한다), 워커 파일은 `pnpm exec msw init public/ --save`로 생성한다. CI에도 `pnpm test` 단계를 넣는다.

**`process.env` 직접 접근 → `env` 스키마 경유** — `src/shared/config/env.ts`(클라이언트, Zod)와 `server-env.ts`(서버 전용, `server-only`)를 신설했다. `api.constant.ts`·`axios.ts`가 `env.<KEY>`를 읽도록 바뀌었다. **`server-env.ts`를 `@/shared/config` 배럴에 re-export하지 말 것** — 배럴은 클라이언트가 import하므로 그 순간 모든 클라이언트 컴포넌트의 빌드가 깨진다. 검증 정책은 "미설정은 기본값으로 통과, 형식 오류는 프로덕션에서 빌드 실패"다.

**서버 사이드 페칭 경로 신설** — `src/shared/lib/server-fetch.ts`의 `serverFetch`. 기존 `axiosInstance`는 브라우저 전용이라 Server Component에서 쓰면 `ERR_INVALID_URL` + 빈 Authorization 헤더가 났는데, 지금까지 그 대안이 문서에만 있고 코드에는 없었다. `server-only`를 import하므로 `@/shared/lib` 배럴에서 **의도적으로 제외**돼 있다 — 직접 경로로 import한다.

**`src/mocks`는 레이어가 아니다** — shared·entities·features·layouts에서 `@/mocks` import가 ESLint error로 차단된다(msw가 프로덕션 번들에 들어간다). 목킹 배선은 app 레이어(`Providers` → `MswProvider`)에만 둔다. 테스트는 예외다.

**ESLint 테스트 블록이 배열 마지막으로 이동** — flat config는 뒤에 오는 설정이 같은 규칙을 통째로 덮는다. 테스트 파일의 파일명·export 형태·레이어 규칙을 해제하려면 그 블록들보다 **뒤에** 있어야 한다. `eslint.config.mjs`를 덮어쓸 때 이 순서를 유지할 것.

**커밋 메시지 검사 추가 (commitlint)** — `.husky/commit-msg` 훅과 `commitlint.config.mjs`가 추가됐다. 타입은 `.github/github_rules.md`의 13종(`feat`·`add`·`fix`·`bugfix`·`refactor`·`style`·`cleanup`·`remove`·`move`·`docs`·`chore`·`gitfix`·`test`)이고 제목 끝 마침표는 금지다. 기존 커밋 습관과 다르면 `commitlint.config.mjs`의 `type-enum`을 프로젝트 규칙에 맞춰 고친다.

**`NEXT_PUBLIC_SITE_URL` 설정 필요** — `metadataBase`·canonical·OG·`sitemap.xml`·`robots.txt`가 이 값을 쓴다. 미설정 시 기본값 `http://localhost:3000`이 적용되어 **배포본의 OG 링크가 localhost로 나간다.** `.env.local`과 배포 워크플로우 build-arg 양쪽에 실제 도메인을 넣는다.

**`Dockerfile`·`.dockerignore` 신설** — 지금까지 `deploy.yaml`이 Dockerfile을 전제하면서 정작 저장소에 없었다. standalone 산출물을 담는 multi-stage 이미지이며 `HEALTHCHECK`는 새로 추가된 `/api/health`를 호출한다. `NEXT_PUBLIC_*`는 빌드 타임에 인라인되므로 환경별로 이미지를 따로 빌드해야 한다.

**Dependabot 메이저 차단 + README 버전 열 제거** — `dependabot.yml`을 복사해 간 프로젝트는 npm·github-actions 양쪽에 `dependency-name: "*"` + `update-types: ["version-update:semver-major"]` ignore를 추가한다(메이저는 수동 마이그레이션). README 기술 스택 표에 `버전` 열을 두고 검사 F를 복사해 간 프로젝트는 그 열을 지우고 `scripts/validate-docs.mjs`·`scripts/__tests__/validate-docs.test.mjs`를 함께 덮어쓴다 — 그대로 두면 Dependabot이 `package.json`만 갱신하므로 버전이 바뀌는 모든 PR이 문서 검사에서 떨어진다.

**`.github/CODEOWNERS`의 `@itandsy/CHANGE-ME` 교체** — 실제 팀·개인 핸들로 바꾸고, 저장소 Settings → Branches에서 "Require review from Code Owners"를 켠다. 교체 전까지는 자동 리뷰어 지정이 동작하지 않는다.

### 추가

- **표준 산출물** — `src/app/sitemap.ts`·`robots.ts`·`opengraph-image.tsx`·`api/health/route.ts`. `layout.tsx` 메타데이터에 `metadataBase`·`title.template`·`openGraph`·`twitter`·`alternates.canonical`·`robots`·`icons` 추가.
- **`src/instrumentation.ts`** — 서버 계측 훅(`register`·`onRequestError`). 에러 모니터링 SDK를 붙이는 정본 위치이며 지금은 구조화된 콘솔 로그만 남긴다.
- **`.github/dependabot.yml`** — npm·github-actions 주간 갱신. react/lint/testing 그룹으로 묶고, next 메이저와 `@itandsy/*`(비공개 레지스트리)는 제외.
- **`.nvmrc`** — Node 22 고정.
- **`docs/14-testing/테스트-가이드.md`** — 작성 규칙, MSW 사용법, jsdom 한계(내비게이션 미지원 회피).

### 문서 정합

- **README 기술 스택 표가 실물과 7행 어긋나 있던 것**을 수복하고, `패키지` 열(백틱 npm 이름)을 추가해 기계 대조가 가능한 형태로 바꿨다. 스크립트 표에는 `validate:docs`·테스트 3종을 추가했다.
- **`validate-docs` 검사 F 신설** — README 기술 스택 표의 버전과 `package.json` 의존성 범위를 문자 단위로 대조하고, 스크립트 표와 `package.json` scripts를 **양방향**으로 대조한다. 고의 드리프트를 주입해 검출되는 것을 확인했다.
- **검사 F 개정 (2026-09-08)** — 버전 열 대조가 Dependabot과 충돌했다 — 봇은 `package.json`만 갱신하므로 npm PR 5건 중 4건이 CI에서 실패했고, 그중 3건(next 보안 패치 포함)은 문서 검사만이 원인이었다. README에서 `버전` 열을 제거하고 검사를 "패키지 실재 + 버전 문자열 부재 + 스크립트 표 양방향"으로 바꿨으며, 모든 `.md`에서 의존성명 옆의 버전 문자열 사본(JSON 의존성 줄·괄호 버전·`pkg@버전`)을 잡는 F-3을 추가했다(docs 2곳의 사본을 함께 제거). 같은 날 `dependabot.yml`에 npm·github-actions 메이저 전면 ignore를 넣었다 — eslint 9→10 그룹 PR이 lint 로딩을 실제로 깨뜨렸다.
- 환경 변수·폴더 구조·온보딩·문서 인덱스·`/design`·`/logic`·`/connect-api`의 DoD 테스트 항목을 실물에 맞췄다.
- **docs 45개 파일 전수 ↔ 실물 대조** — 서버 페칭 정본을 `serverFetch`로 통일(문서 9곳이 `getCookieServer` + `fetch` 수동 조합을 정본으로 시연하고 있었다), 실물 발췌 오류 교정(`getUserProfile` 엔드포인트 상수 · `useDebounce` 시그니처 · `useInfiniteScroll` 파라미터 · `Providers`의 `MswProvider` · `layout.tsx` metadata), 금지 패턴을 정답으로 가르치던 예제 교정(`process.env` 직접 접근 · `redirect("/login?…")`), 토스트 호출을 `toast()`로 통일.
- **`validate-docs` 검사 G 확장 + 검사 H 신설** — G의 라우트 정규식이 정확 일치라 `"/login?error=…"` 같은 변종을 놓치던 빈틈을 메웠고(마크다운 인라인 코드 스팬과 구분되도록 백틱은 제외), H는 같은 코드펜스 안의 `getCookieServer(` + `fetch(` 조합을 잡아 서버 페칭 정본 우회를 차단한다. 두 검사 모두 `scripts/__tests__/validate-docs.test.mjs`에 회귀 테스트를 두었다. **조치**: `scripts/validate-docs.mjs`와 그 테스트를 함께 덮어쓸 것.

### 이전 회차 — 파생 프로젝트 조치 필요

**CI에 패키지 접근 권한 부여** — GitHub Actions는 기본 `GITHUB_TOKEN`으로 `@itandsy/design-system`을 받는데, 이는 해당 저장소가 패키지 접근 권한을 받았을 때만 통한다. 새 저장소를 만들면 design-system 패키지 설정(Package settings → Manage Actions access)에서 **Read 권한을 추가**해야 한다. 빠뜨리면 `pnpm install`이 `ERR_PNPM_FETCH_403`으로 멈추고 Lint·Type check·Build는 실행조차 되지 않는다.

**Node 22.13+ 필요** — `packageManager`의 pnpm 11.9.0이 Node 22.13 미만에서 실행되지 않는다. CI 워크플로와 로컬 개발 환경 모두 Node 22 이상으로 맞춘다. (`ci.yml`의 `node-version`, `package.json`의 `engines.node`)

**하네스 자산 회수 — `.claude/` 전체를 다시 복사할 것** (감사 3회차) — 지금까지 `/build-feature`·`/review-loop`·`/maintain`이 **개인 머신의 `~/.claude/`에만** 있어서, clone한 팀원에게는 따라오지 않았다. 이제 저장소가 정본을 담는다.

| 회수한 것           | 경로                                                                    |
| ------------------- | ----------------------------------------------------------------------- |
| 워크플로우 3종      | `.claude/workflows/{build-feature,implement-feature,review-and-fix}.js` |
| 루프 커맨드 3종     | `.claude/commands/{build-feature,maintain,review-loop}.md`              |
| `/loop` 기본 루브릭 | `.claude/loop.md`                                                       |

**Definition of Done 신설 — checker 게이트가 비어 있던 문제** — `.claude/workflows/implement-feature.js`는 checker에게 `design.md`/`logic.md`/`connect-api.md`의 "Definition of Done" 섹션을 읽어 판정하라고 지시하는데, 정작 그 섹션이 없어 게이트가 판정 근거 없이 돌고 있었다. 세 커맨드에 기계 판정 가능한 DoD를 추가했다(공통 10항목 + 단계 고유 항목 + 스모크 전제 런타임 항목 + vitest 조건부). **파생 프로젝트는 세 커맨드 파일을 덮어쓸 것.**

**`.claude/settings.json`에 permissions 추가** — pnpm 검증 명령·읽기 전용 git·Playwright/Figma MCP를 allow, `npm:*`/`yarn:*`과 파괴적 명령을 deny로 넣었다. 없으면 무인 루프가 승인 프롬프트에서 멈춘다. 파일을 덮어쓰되, 프로젝트 고유 훅을 추가해 뒀다면 `hooks` 절은 병합할 것.

**`globals.css` 서술이 뒤늦게 실물을 따라옴 (문서만 변경, 코드 변경 없음)** — 감사 2회차의 [#2 `fonts.css` import 제거](#2-ds-fontscss-import-제거--보조-글꼴이-등록되지-않음)·[#3 레이어 구조 변경](#3-globalscss-레이어-구조-변경--적용-후-dev-서버-재시작-필수)으로 코드는 이미 3-import + `layer(itandsy)`로 바뀌어 있었는데, `CLAUDE.md`·`README.md`·`docs/02-architecture/폴더-구조.md`·`.claude/skills/tailwind-css-patterns/`가 "정본 4-import(fonts 포함)" 서술을 그대로 들고 있어 실물과 모순됐다. 이번에 문서를 전부 맞췄다.

**파생 프로젝트 조치**: 코드 마이그레이션은 위 #2·#3을 따르면 되고 새로 할 일은 없다. 다만 **문서를 복사해 간 프로젝트는 위 4개 문서를 덮어쓸 것** — 그대로 두면 팀원이나 AI 에이전트가 잘못된 4-import 서술을 보고 `globals.css`를 되돌린다.

**수복 4회차(2026-08-21) 반영분** — 아래 항목은 파생 프로젝트가 해당 파일을 덮어쓰거나 설정을 병합해야 한다.

- **axios 401 오리진 가드** — 자기 API 오리진이 아닌 응답의 401이 토큰 갱신·로그인 리다이렉트를 트리거하지 않게 가드. 정본(`src/shared/lib/axios.ts`)을 덮어쓸 것. (이 항목이 요구하던 "웹뷰 사본도 함께 덮어쓰기"는 같은 회차의 아래 **웹뷰 axios 복제 제거**로 불필요해졌다 — 사본이 더 이상 이 로직을 갖지 않는다.)
- **`@types/node` ^22 상향** — 런타임(Node 22, CI·pnpm 11.9 요구)과 타입 정의의 불일치 해소. `devDependencies` 갱신.
- **`.claude/settings.json` deny 보강** — `npx`/`pnpx` 실행 차단 추가(pnpm 고정 우회 방지). deny 목록에 병합할 것.
- **`.claude/agents/checker.md`·`test-writer.md` pnpm화** — 검증 명령을 `pnpm`/`pnpm exec`로 고정. 글로벌 사본과 **의도적으로 다르다** — 글로벌로 덮어쓰지 말 것 (CLAUDE.md "agents 동기화 계약" 참고).
- **`scripts/validate-docs.mjs` 신설** — 문서 드리프트 4유형(styles.css `layer(itandsy)` 누락 · 폐기 구조 서술(4계층·세그먼트 딥임포트) · commands/agents npm/npx 표기 · DoD 공통 섹션 3중 복제 대조)을 기계 검출. 스크립트 복사 + `package.json`에 `validate:docs` 등록 + `ci.yml`의 Validate docs 단계까지 **세트로** 가져갈 것.
- **same-layer import 정책 확정** — 같은 레이어의 다른 슬라이스는 **내부 파일 직접 import 금지**, 배럴 경유는 **단방향·타입 위주만 허용**. `eslint.config.mjs`와 관련 문서를 함께 덮어쓸 것.
- **`useScrollLock` 클래스 카운팅** — 중첩 잠금(모달 위 모달)에서 먼저 닫힌 쪽이 잠금을 통째로 풀던 문제를 카운팅 방식으로 수정. 훅 파일 교체.

**docs/spec 기획 산출물 통합 제거** — 기획 정본 스냅샷(`docs/spec/`)을 `/design`·`/logic`·`/connect-api`의 1급 입력으로 읽던 통합을 걷어냈다. 이 보일러플레이트는 기획문서 입력 없이 **Figma 중심 흐름만** 쓴다 — 커맨드 3종이 Figma 단일 흐름(디자인 URL·디스크립션·제공된 API 명세)으로 복원됐고, `docs/spec/` 폴더와 관련 서술(CLAUDE.md·docs/00-README.md)을 함께 제거했다. **파생 프로젝트 조치**: 커맨드 3종(`.claude/commands/{design,logic,connect-api}.md`)과 `CLAUDE.md`를 덮어쓸 것.

**eslint-plugin-unicorn ^65 → ^64 폴백** — ^65가 도입한 신규 규칙이 기존 코드에서 에러를 내 ^64.0.0으로 확정했다(`package.json` 반영 완료). ^65로 이미 올린 파생 프로젝트는 ^64로 되돌리거나 신규 규칙 위반을 직접 정리한 뒤 유지할 것.

**`templates/` → `optional/` 개명 + 웹뷰 axios 복제 제거 (2026-08-21)** — 선택 모듈 폴더의 이름과 내부 구조를 함께 정리했다. **파생 프로젝트는 아래 3건을 순서대로 반영할 것.**

1. **폴더 개명 `templates/` → `optional/`** — `templates`는 저장소 안에서 `.github/PULL_REQUEST_TEMPLATE`·글로벌 하네스 `~/.claude/templates/`와 이름이 겹치고, Next App Router의 예약 파일명 `template.tsx`와도 혼동된다. 실제 성격은 "복사해서 켜는 선택 모듈"이므로 `optional/`로 바꿨다. 함께 바뀐 것: `package.json`의 `type-check:templates` → **`type-check:optional`**, 루트 `tsconfig.json`의 `exclude`, `optional/tsconfig.json`, README·docs·커맨드의 경로 표기.

2. **웹뷰 axios가 정본을 복제하지 않는다** — `axios-webview.ts`(372줄)가 정본 `src/shared/lib/axios.ts`의 401 대기열·`_retry` 가드·`redirectToLogin()`·`isApiOriginRequest()`·쿠키 전략을 통째로 복제하고 있었고, 동기화는 주석·README 규약에만 의존했다. 실제로 감사 2회차에서 `_retry` 가드가 정본에만 들어가 웹뷰 토큰 갱신이 무한 반복된 사고가 있었다. 정본을 **전략 패턴**으로 재구성해 복제를 없앴다.
   - 정본이 `TokenStrategy` 인터페이스 · `webTokenStrategy`(쿠키) · `setupAuthInterceptor(instance, strategy)` · `redirectToLogin` · `isApiOriginRequest` · `REQUEST_TIMEOUT_MS`를 export한다. 기본 배선은 파일 맨 아래 `setupAuthInterceptor(axiosInstance, webTokenStrategy)` 한 줄.
   - 템플릿은 `webViewTokenStrategy`와 `getTokenStrategy()`만 갖는다(372줄 → 100줄). 웹 전략은 정본에서 import한다.
   - 같은 김에 인터셉터의 Authorization 처리를 대소문자 무시로 고쳤다. 호출부가 `authorization`(소문자)으로 넘긴 헤더를 `.Authorization` 프로퍼티 접근이 보지 못해 사용자 토큰으로 조용히 덮어쓰던 문제다 — presigned URL 업로드나 외부 Basic 인증에서 자격증명이 바뀐다. 조회는 `headers.has()`, 부착은 `headers.set()`을 쓴다. 회귀 테스트를 `src/shared/lib/__tests__/axios.test.ts`에 추가했다.
   - 웹뷰 파일은 정본에서 **타입만**(`import type { TokenStrategy }`) 가져온다. `getTokenStrategy(webStrategy)`가 웹 전략을 인자로 받는 이유가 이것이다 — 값으로 import하면 정본이 웹뷰 파일을 import하는 순간 런타임 순환이 생기고, 어떤 모듈이든 `axios-webview`를 정본보다 먼저 평가하면 부팅이 TDZ `ReferenceError`로 죽는다.
   - **조치**: `src/shared/lib/axios.ts`를 덮어쓸 것. `axiosInstance`의 이름·export 형태는 그대로라 `entities`·`features` 호출부는 수정이 필요 없다. 웹뷰를 쓰는 프로젝트는 `optional/webview/lib/axios-webview.ts`도 함께 덮어쓰고, 정본 맨 아래 배선을 `setupAuthInterceptor(axiosInstance, getTokenStrategy(webTokenStrategy))`로 바꾼다(절차: `optional/webview/README.md` 5단계).

3. **`optional/webview/`의 `hooks/index.ts`·`lib/index.ts` 삭제** — 복사하면 `src/shared/hooks/index.ts`·`src/shared/lib/index.ts`(공용 배럴)를 덮어써 빌드가 깨지는 파일들이다. `utils/`·`providers/` 배럴은 신규 하위 폴더(`src/shared/utils/webview/`·`src/app/providers/webview/`)로 들어가 충돌하지 않으므로 그대로 둔다 — 기존 파일과 정면 충돌하는 것은 이 둘뿐이었다. 배럴을 없애고 README의 export 스니펫이 그 역할을 대신한다.

**`validate-docs` 검사 E 추가 — 글로벌 하네스 경로 오염** — 위 개명 작업에서 `s|templates/|optional/|g`가 `CLAUDE.md`의 `~/.claude/templates/workflows/`(글로벌 하네스 경로)까지 바꿔 버렸다. lint·type-check·기존 docs 검사 어느 것도 잡지 못한다. 모든 `.md`에서 `~/.claude/<세그먼트>`가 화이트리스트 밖이면 위반으로 잡는 검사를 추가했다. **조치**: `scripts/validate-docs.mjs`를 덮어쓸 것.

---

## [2026-08-05] — 감사 2회차

8개 관점 병렬 감사에서 나온 97건(high 22 / medium 43 / low 32) 중 90건 수복. 나머지는 보류 사유와 함께 기록만 해 두었다.

### ⚠️ 파생 프로젝트 조치 필요

아래 8건은 **복사해 간 프로젝트가 손을 대야** 한다. 나머지 변경은 파일을 최신 보일러플레이트로 덮어쓰기만 하면 된다.

#### 1. `useMediaQuery` 브레이크포인트가 DS 실측값으로 바뀜

`src/shared/hooks/use-media-query.ts`의 경계가 Tailwind 기본값에서 DS `theme.css`가 실제로 덮어쓰는 값으로 교정됐다. **JS 분기 지점이 달라진다.**

| 키          | 이전(Tailwind 기본) | 현재(DS 실측)   |
| ----------- | ------------------- | --------------- |
| `xs`        | 0~639px             | **0~599px**     |
| `sm`        | 640~767px           | **600~991px**   |
| `md`        | 768~1023px          | **992~1199px**  |
| `lg`        | 1024~1279px         | **1200~1279px** |
| `xl`        | 1280~1535px         | 1280~1535px     |
| `2xl`       | 1536px~             | 1536px~         |
| `isMobile`  | 0~767px             | **0~991px**     |
| `isTablet`  | 768~1023px          | **992~1199px**  |
| `isDesktop` | 1024px~             | **1200px~**     |

> DS가 추가하는 `detail-desktop`(1366px)은 `xl`~`2xl` 구간과 겹쳐 배타적 사다리에 넣을 수 없으므로 CSS 전용(`detail-desktop:` variant)으로만 쓴다.

**조치**: 훅 파일을 교체한 뒤, `isMobile`/`isTablet`/`isDesktop`으로 레이아웃·동작을 나누던 지점을 새 경계 기준으로 다시 확인한다. 특히 768~991px 구간이 이전에는 태블릿이었으나 지금은 모바일이다.

#### 2. DS `fonts.css` import 제거 — 보조 글꼴이 등록되지 않음

`src/app/globals.css`에서 `@import "@itandsy/design-system/fonts.css"`를 뺐다. next/font/local이 공급하는 Pretendard와 DS가 공급하는 Pretendard(2MB, 내용 동일)가 이중 등록돼 preload한 사본이 버려지고 있었기 때문이다.

부작용은 **보조 글꼴 HancomMalangMalang**(`--font-malang`)이다. DS `fonts.css`가 유일한 공급처라, 이 글꼴을 쓰는 화면(DS `Dialog`의 `subTitle` 등)은 지금 폴백 글꼴로 렌더된다.

**조치**: 보조 글꼴이 필요한 프로젝트만 `globals.css`에 아래 한 줄을 되살린다(Pretendard가 이중 등록되는 대가를 감수하는 선택이다). CSS `@import`는 `@charset`·`@layer` 문 외의 어떤 규칙보다도 앞서야 유효하므로, **기존 import 블록 안(`@import "tailwindcss"` 앞)** 에 넣어야 한다. `@theme` 블록 뒤나 파일 하단에 붙이면 조용히 무시된다.

```css
@import "@itandsy/design-system/fonts.css";
```

#### 3. `globals.css` 레이어 구조 변경 — 적용 후 dev 서버 재시작 필수

DS `styles.css`는 자체 완결 Tailwind 빌드라 무조건부 베이스 유틸(`.flex-col` 등)까지 담고 있고, 같은 `utilities` 레이어에서 선언 순서로 앱의 `sm:`/`md:` 반응형 유틸을 이기고 있었다. DS를 전용 레이어로 격리해 해결했다.

```css
@layer theme, base, components, itandsy, utilities;

@import "tailwindcss";
@import "@itandsy/design-system/theme.css";
@import "@itandsy/design-system/styles.css" layer(itandsy);
```

`components` 뒤(DS 컴포넌트가 preflight에 밀리지 않음) · `utilities` 앞(앱 반응형이 DS 베이스 유틸을 이김) 위치가 핵심이다.

**조치**: `globals.css`의 상단 import 블록을 위 형태로 바꾼 뒤 **dev 서버를 재시작**한다. Turbopack 핫리로드는 `@layer` 순서 변경을 반영하지 못해, 재시작 전에는 고쳤는데도 증상이 그대로 보인다.

#### 4. `next.config.mjs`의 `output`이 옵트인으로 변경

`output: "standalone"` 고정 → `NEXT_OUTPUT=standalone`일 때만 활성. 고정값이면 `pnpm start`(= `next start`)와 함께 쓸 수 없어 경고가 났다.

```js
output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
```

**조치**: `.next/standalone`을 복사하는 Dockerfile로 배포하는 프로젝트는 **빌드 단계에 `NEXT_OUTPUT=standalone`을 넘겨야** 한다. 안 넘기면 `.next/standalone`이 생성되지 않아 이미지 빌드가 깨진다. 보일러플레이트의 `.github/workflows/deploy.yaml`은 `build-args`에 이미 명시해 두었다.

#### 5. 필드 인라인 오류 규약 변경 — `FieldErrorText`는 예외용

이전 규약은 "필드 인라인 오류는 `FieldErrorText`"였다. 그런데 DS `TextField`·`TextBox`·`ComboBox`는 `negative` prop이 오류 문구를 **직접 렌더**하므로, `FieldErrorText`를 병기하면 **같은 문구가 두 번 나온다.**

| 입력                                 | 오류 전달            | 비고                                          |
| ------------------------------------ | -------------------- | --------------------------------------------- |
| `TextField` / `TextBox` / `ComboBox` | **`negative`** prop  | `FieldErrorText`를 함께 쓰지 않는다           |
| `SelectBox`                          | **`FieldErrorText`** | 오류 prop 없음 — `aria-describedby` 직접 연결 |
| `CheckBox` / `Radio` / `Switch`      | **`FieldErrorText`** | 오류 prop 없음                                |
| 커스텀 필드(파일 업로드 등)          | **`FieldErrorText`** | DS 미제공                                     |

**조치**: DS 입력 아래에 `FieldErrorText`를 붙여 둔 폼이 있으면 `negative={errors.x?.message}`로 옮기고 `FieldErrorText`를 제거한다. 판정표 정본은 `CLAUDE.md`의 "필드 인라인 오류" 절.

#### 6. `.gitignore` env 블록 재작성 — 이제 `.env`가 무시된다

이전에는 `.env*.local`과 `.production.env`/`.staging.env`/`.env.development`만 적혀 있어, Next.js가 실제로 로드하는 `.env`·`.env.production`·`.env.staging`이 **추적 대상으로 남아 있었다**.

```gitignore
# env files — Next.js가 로드하는 모든 env 파일을 제외한다 (.env, .env.local, .env.<mode>, .env.*.local)
# 템플릿인 .env.example만 추적한다.
.env*
!.env.example
```

**조치**: 이 파일들을 이미 커밋해 온 프로젝트는 `.gitignore`만 바꿔도 **이미 추적 중인 파일은 계속 커밋된다.** 추적을 직접 끊어야 한다.

```bash
git rm --cached .env .env.production .env.staging   # 존재하는 것만
git commit -m "chore: 커밋되어 있던 env 파일 추적 해제"
```

> 히스토리에 이미 올라간 값은 이 명령으로 지워지지 않는다. 실제 시크릿이 들어 있었다면 **키 로테이션**까지 해야 한다.

#### 7. 테마 `storageKey`를 프로젝트 고유 값으로

DS 기본 `storageKey`("itandsy-theme")를 그대로 쓰면 같은 오리진(예: `localhost:3000`)에서 돌던 다른 itandsy 앱이 저장한 테마 모드를 그대로 물려받는다. `src/shared/config/theme.ts`에 `THEME_STORAGE_KEY`를 신설하고 `ThemeProvider`·`ThemeScript` 양쪽에 넘기게 했다.

```ts
export const THEME_STORAGE_KEY = "next16-boilerplate-theme";
```

**조치**: 값을 **프로젝트명 기준**으로 바꾼다(`"<프로젝트명>-theme"`). `ThemeProvider`와 `ThemeScript`에 **같은 값**이 가야 한다.

#### 8. `templates/`가 lint·type-check 대상이 됨

이번 감사에서 high 22건 중 9건이 `templates/webview`에서 나왔다. 원인은 코드 품질이 아니라 구조였다 — ESLint `ignores`와 tsconfig `exclude` 양쪽에 들어 있어 **아무도 검사하지 않았고**, 본체가 이미 고친 결함(`_retry` 가드 등)이 그대로 살아 있었다.

- `templates/tsconfig.json` 신설 — 루트를 `extends`하되 `include`를 `templates/`로 한정하고, `paths`로 "복사된 뒤의 경로"를 현재 위치에 되돌려 매핑한다. (프로그램을 분리한 이유: 루트에 포함하면 웹뷰용 `global.d.ts`의 `Window` 확장이 앱 전역 타입으로 새어나간다.)
- `eslint.config.mjs`의 전역 `ignores`에서 `templates/**` 제거.
- `package.json`의 `type-check`가 앱과 templates 두 프로그램을 모두 돈다(`type-check:templates`로 개별 실행 가능).

**조치**: 웹뷰를 쓰지 않는 프로젝트는 **`templates/`를 통째로 지운다.** 남겨 두면 CI·pre-push·stop-gate가 계속 검사한다. 지울 경우 `package.json`의 `type-check`에서 `&& pnpm run type-check:templates`도 함께 뺀다.

### 추가

- **`CHANGELOG.md`** 신설 — 복사해 간 프로젝트가 "무엇이 바뀌었고 내 쪽에서 뭘 해야 하나"를 확인할 통로. 앞으로 감사 회차마다 여기에 쌓는다.
- **`templates/tsconfig.json`** 신설 — `templates/`를 별도 프로그램으로 타입체크한다(위 8번).
- **`.github/workflows/deploy.yaml`**: `build-args`에 `NEXT_OUTPUT=standalone` 추가(위 4번).

### 변경

- **`globals.css`**: DS `styles.css`를 `layer(itandsy)`로 격리(위 3번). `@theme --breakpoint-xs: 0px` 추가 — DS `theme.css`의 자동 생성분에 `xs`가 없어 `xs:` 클래스가 조용히 사라지고 있었다. 죽은 CSS 규칙 제거.
- **`src/proxy.ts`**: `matcher`를 확장자 화이트리스트에서 **제외 패턴**으로 전환. 공개 경로를 세그먼트 경계로 매칭한다(`/auth`가 `/authors`를 삼키지 않음). `/auth`를 콜백 경로로 분리해 인증 상태에서도 홈으로 튕기지 않는다.
- **`src/shared/lib/axios.ts`**: 갱신 실패 리다이렉트에 `basePath`·복귀 경로·재진입 차단 추가. 토큰 갱신 요청에 `timeout` 지정.
- **`src/shared/config/theme.ts`**: `THEME_STORAGE_KEY` 신설(위 7번). 사실과 어긋난 죽은 주석 154줄 삭제.
- **`src/shared/ui/CommonDialog.tsx`**: `contentKey` 강제 리마운트 제거 — 열림 1회당 content가 3회 마운트되고 있었다. `Dimmer`와 DS `Overlay`의 이중 딤, 효과 없는 페이드인 래퍼 정리.
- **`src/features/auth/LoginForm.tsx`**: 인라인 오류를 `FieldErrorText`에서 DS `TextField`의 `negative` prop으로 이관(위 5번).
- **`templates/webview/`**: 토큰 저장소를 localStorage에서 쿠키로 맞춰 본체(`src/proxy.ts`·`src/features/auth`)와 동일한 인증 경로를 쓰게 했다. README 복사 절차의 대상 경로를 실제 폴더 구조에 맞춤(`src/types/` → `src/shared/types/`, `src/shared/providers/` → `src/app/providers/`).
- **문서**: `docs/07-nextjs-specific/프록시.md`·`docs/08-state-management/TanStack-Query-사용법.md` 등이 실물과 어긋나거나 크래시 패턴(RSC에서 axios `await`)을 권장하던 것을 실물 기준으로 교정.

### 수정

- **`CommonDialog` 리마운트** — 다이얼로그를 한 번 여는 동안 content가 3회 마운트돼, 내부 폼 상태·`useEffect`가 매번 초기화되고 있었다.
- **`proxy` 쿼리스트링 유실** — 로그인 리다이렉트가 원래 경로만 넘기고 쿼리를 버려, 로그인 후 복귀하면 필터·페이지 상태가 사라졌다. 이제 `redirect` 파라미터에 `pathname + search`를 담는다.
- **`proxy`의 `.well-known` 차단** — `.well-known`·`sw.js` 등 쿠키 없이 접근하는 경로가 `/login`으로 307되고 있었다. App Links/Universal Links 검증과 서비스워커 등록이 깨지는 원인.
- **`axios` 리다이렉트 루프** — 토큰 갱신 실패 시 `/login`으로 보내는 경로에 재진입 차단이 없어, 로그인 페이지 자체가 401을 받으면 무한 리다이렉트가 됐다. 절대 URL 요청(외부 API)에 `Bearer`가 붙던 문제도 함께 수정.
- **웹뷰 무한 갱신 루프** — `templates/webview/lib/axios-webview.ts`의 응답 인터셉터에 `_retry` 가드가 없어, 갱신 후 재시도한 요청이 또 401이면 갱신을 무한 반복했다. 본체 `axios.ts`는 이미 고쳐져 있었으나 templates만 검사 사각지대에 있어 남아 있었다.
- **폰트 이중 번들** — next/font와 DS `fonts.css`가 내용이 같은 Pretendard 2MB를 각각 등록해 preload한 사본이 버려지고 있었다(산출물 woff2 2개 → 1개).
- **`useModalHistory`** — 열린 채 언마운트되면 히스토리 엔트리가 누수됐다. 더미 엔트리가 최상단일 때만 되돌리도록 마커로 판별하고, `pushState`에 기존 state를 펼쳐 Next 내부 키(`__NA`)를 보존한다.
- **`useScrollRestore`** — 저장값이 항상 0이었다(언마운트 시점의 `window.scrollY`는 DOM 제거 클램프와 Next의 `scrollTop=0`으로 0이 된다). rAF로 추적하는 ref로 교체.
- **`useScrollLock`** — 재잠금 시 스크롤 위치가 소실되던 문제.
- **쿠키 유틸** — 값 인코딩 누락, 동명 쿠키가 2개일 때 잘못된 값 반환(이제 `null`), PII를 담는 장기 쿠키 등.

### 보안

- **`.gitignore`**: `.env`·`.env.production`·`.env.staging`이 무시되지 않던 문제(위 6번). Claude Code 개인 설정(`.claude/settings.local.json`)도 제외 목록에 추가.
- **웹뷰 브릿지 `message` 리스너 origin 미검증** — `templates/webview`에서 임의 오리진의 `postMessage`를 브릿지 응답으로 받아들이고 있었다.
- **의존성 취약점 14건 → 0건**: `next` 16.2.12 · `sharp` 0.35.3 업그레이드, `postcss`·`brace-expansion`은 `pnpm-workspace.yaml` override로 해소. (`pnpm audit` 0건)

---

## [2026-08-05] — 감사 1회차

7개 차원 병렬 감사에서 확정된 62건 수복. 주요 축은 DS 재구현 제거(로그인·error·not-found·loading의 자체 구현을 DS 컴포넌트와 시맨틱 토큰으로 교체, 중복이던 `cn.util.ts` 제거), `proxy` matcher와 보안 헤더 강화, 훅의 hydration mismatch 제거와 axios 401 무한 갱신 루프 차단, `widgets`를 `layouts`로 일원화하고 FSD 레이어 경계를 ESLint로 강제, 문서 드리프트 정리다. 상세는 커밋 `d089848`을 참고한다.
