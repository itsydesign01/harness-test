# CLAUDE.md — 프로젝트 컨텍스트

## 프로젝트 개요

- **프로젝트**: next16-boilerplate
- **기술 스택**: Next.js 16 (App Router, Turbopack) + React 19 + TypeScript(strict) + **Tailwind CSS v4** + **@itandsy/design-system** + TanStack Query + Zustand + React Hook Form + Zod
- **테스트**: Vitest(jsdom) + Testing Library + **MSW**(테스트·개발 목킹 공용)
- **패키지 매니저**: **pnpm** (`pnpm@11.9.0`) — `npm`/`yarn` 사용 금지

---

## ⭐ 최우선 규칙 — @itandsy/design-system

이 프로젝트의 UI는 **사내 디자인 시스템 `@itandsy/design-system`(Tailwind v4 + tailwind-variants + Radix)** 를 기준으로 한다. 새 UI를 만들 때 **먼저 DS에 있는지 확인**하고, 있으면 반드시 import해서 쓴다. 자체 재구현 금지.

### 1) 컴포넌트는 DS에서 import (재구현 금지)

버튼·인풋·오버레이·컨트롤 등은 이미 DS에 있다. 아래는 자주 쓰는 것.

| 용도          | DS export                                                     |
| ------------- | ------------------------------------------------------------- |
| 주요 버튼     | `SolidPrimary`                                                |
| 아웃라인 버튼 | `OutlinedPrimary` / `OutlinedSecondary` / `OutlinedAssistive` |
| 텍스트 버튼   | `TextPrimary` / `TextAssistive`                               |
| 저수준 버튼   | `Button` (`variant`/`intent`/`size`) · `IconButton`           |
| 텍스트 입력   | `TextField` / `TextBox`                                       |
| 선택 입력     | `SelectBox` / `ComboBox`                                      |
| 컨트롤        | `CheckBox` / `RoundCheckBox` / `Radio` / `Switch`             |
| 오버레이      | `Dialog` / `BottomSheet` / `DropdownMenu` / `Dimmer`          |
| 토스트        | `toast`(함수) / `Toaster`(컨테이너)                           |
| 기타 원자     | `Chip` / `Segment` / `Tabs` / `Badge` / `Label` / `Tooltip`   |
| 테마·유틸     | `ThemeProvider` / `ThemeScript` / `useTheme` / `cn`           |

```tsx
import { SolidPrimary, Dialog, TextField } from "@itandsy/design-system";
```

> 프로젝트에는 `CommonDialog`([src/shared/ui](src/shared/ui))처럼 DS를 감싼 래퍼가 이미 있다. 새로 만들기 전에 `src/shared/ui`를 먼저 확인. Empty 상태는 `EmptyState`(src/shared/ui)를 쓴다.

### 2) DS 컴포넌트 prop 규칙 (react-common과 다름 — 중요)

| 항목        | ❌ 구 방식 (react-common) | ✅ design-system                                                    |
| ----------- | ------------------------- | ------------------------------------------------------------------- |
| 버튼 텍스트 | `label="저장"`            | **`children`**: `<SolidPrimary>저장</...>`                          |
| 비활성      | `disabled`                | **`disable`** (`disabled`는 호환 alias로 존재하나 규약은 `disable`) |
| 열림 상태   | `isOpen` / `onClose`      | **`open` / `onOpenChange`** (구 API는 alias)                        |
| import      | default export            | 전부 **named export**                                               |

### 3) 필드 인라인 오류 — DS `negative` 우선, `FieldErrorText`는 예외용

DS 입력 컴포넌트는 대부분 오류 문구를 직접 렌더한다. 여기에 `FieldErrorText`를 덧붙이면 **문구가 두 번 나온다**.

| 컴포넌트                       | 오류 표시 방법                 | DS가 처리하는 범위                                           |
| ------------------------------ | ------------------------------ | ------------------------------------------------------------ |
| `TextField`                    | `negative={errors.x?.message}` | 오류 링·문구 + `aria-invalid` + `aria-describedby` 자동 배선 |
| `TextBox`                      | `negative={...}`               | 오류 링·문구 + `aria-describedby` 자동 배선                  |
| `ComboBox`                     | `negative={...}`               | 내부 `TextField`에 위임 — `TextField`와 동일                 |
| `SelectBox`                    | **`FieldErrorText`**           | 오류 prop 없음 — 직접 렌더 + `ariaDescribedBy` 연결          |
| `CheckBox`/`Radio`/`Switch` 등 | **`FieldErrorText`**           | 오류 prop 없음                                               |
| 커스텀 필드(파일 업로드 등)    | **`FieldErrorText`**           | DS 미제공                                                    |

- `negative`를 쓰는 컴포넌트에는 `FieldErrorText`를 **함께 쓰지 않는다**.
- `FieldErrorText`를 쓸 때는 `id`를 지정하고 입력 요소의 `ariaDescribedBy`(또는 `aria-describedby`)가 그 `id`를 가리키게 연결한다.
- `negative` 계열은 DS가 `id`에서 오류 문구 id(`{id}-helper`)를 파생하므로 입력에 `id`를 넘겨야 aria 배선이 완성된다.
- 사용 예는 [LoginForm](src/features/auth/LoginForm.tsx) 참고.

### 4) 스타일 = DS 토큰 유틸리티

- 색/타이포/라운드는 **DS 토큰 유틸**을 쓴다: `bg-primary-normal`, `text-label-normal`, `text-body1-normal-bold`, `rounded-largeButton` 등. (구 `text-color-alias-*` 표기 금지 — v4 `@theme` 파생 이름을 사용)
- 이 유틸들은 [globals.css](src/app/globals.css)의 **DS 0.3.x 정본 3-import + 레이어 격리**로 활성화된다 (순서 중요):
  ```css
  @layer theme, base, components, itandsy, utilities;

  @import "tailwindcss";
  @import "@itandsy/design-system/theme.css"; /* 토큰 @theme 등록 → 유틸 생성 */
  @import "@itandsy/design-system/styles.css" layer(itandsy); /* 런타임 변수 + 컴포넌트 */
  ```
  - `layer(itandsy)` 격리 목적: DS `styles.css`는 자체 완결 Tailwind 빌드라 베이스 유틸(`.flex-col` 등)까지 담고 있어, **components 뒤**(DS 컴포넌트가 preflight에 밀리지 않음) · **utilities 앞**(앱의 `sm:`/`md:` 반응형이 DS 베이스 유틸을 이김)에 가둔다. 레이어 순서를 바꾸면 Turbopack 핫리로드가 잡지 못하므로 dev 서버를 재시작한다.
  - `@itandsy/design-system/fonts.css`를 쓰지 않는 이유: 글꼴은 `next/font/local`([src/app/fonts](src/app/fonts))만 쓰며, DS `fonts.css`를 함께 import하면 동일한 Pretendard가 이중 등록돼 preload한 사본이 버려지고 `font-display: swap` 로딩이 CLS(레이아웃 시프트)를 만든다.
- **`dark:` 클래스 금지** — 이 프로젝트는 다크모드 미사용이며, 테마 전환은 `dark:`가 아니라 `data-theme` CSS 변수로 한다. (`.claude/hooks/quality-check.js`가 편집(Edit/Write) 시점에 `dark:`를 발견하면 exit 2로 차단한다 — 커밋 게이트가 아니라 편집 게이트다)
- 여러 클래스는 **`cn()`** 으로 병합한다.
- 브랜드 primary는 파랑(`#00aeff`, DS 기본값은 바이올렛) — [theme.ts](src/shared/config/theme.ts)의 `customThemeTokens`를 두 경로로 공급한다: ① `ThemeProvider`가 하이드레이션 후 DS 컴포넌트에 적용, ② [layout.tsx](src/app/layout.tsx)가 같은 값을 SSR 시점에 `<html style>` 인라인 CSS 변수로 주입(FOUC 방지). DS `theme.css`가 `@theme inline`이 아니라 일반 `@theme`이라 `bg-primary-normal` 유틸은 `var(--color-primary-normal)`을 참조하고, 인라인 스타일이 `:root`를 이기므로 **유틸리티까지 파랑으로 해석된다** — 로컬 `@theme` 재정의는 불필요하다.

- 상세: [Tailwind CSS 가이드](docs/06-code-style/Tailwind-CSS-가이드.md) · [디자인 시스템 가이드](docs/09-libraries/optional/itandsy-design-system.md)

---

## 폴더 구조 (FSD Lite)

```
src/
├── app/          # Next.js App Router (page, layout, providers)
├── layouts/      # 공통 레이아웃 컴포넌트 (Header, Footer 등)
├── features/     # 기능 단위 (사용자 액션)
├── entities/     # 비즈니스 모델·API·쿼리
├── shared/       # ui / hooks / utils / lib / stores / schemas / types / constants / config
├── mocks/        # MSW 목킹 인프라 (레이어 아님 — 개발·테스트 전용)
├── assets/       # 이미지·아이콘·폰트
├── instrumentation.ts  # 서버 계측 훅 (에러 모니터링 연결 지점)
└── proxy.ts      # Next 16 인증 프록시 (구 middleware)
```

`src/mocks`는 레이어가 아니다. shared·entities·features·layouts에서 import하면 **ESLint가 차단**한다
(msw가 프로덕션 번들에 딸려 들어간다). 목킹 배선은 app 레이어의 `Providers`에만 두고, 테스트는 예외다.

### 레이어 의존성

```
app → layouts → features → entities → shared
```

상위 레이어만 하위를 import 가능. **ESLint([eslint.config.mjs](eslint.config.mjs))로 강제**된다. 위반 시 lint 에러.

- 상세: [폴더 구조](docs/02-architecture/폴더-구조.md)

---

## 네이밍 규칙

| 대상                  | 규칙                                         | 예시                                 |
| --------------------- | -------------------------------------------- | ------------------------------------ |
| 컴포넌트              | PascalCase                                   | `UserProfile.tsx`                    |
| 범용 훅(shared/hooks) | kebab-case + `use-`                          | `use-debounce.ts`                    |
| 쿼리/뮤테이션 훅      | `<도메인>.query.ts` / `<도메인>.mutation.ts` | `user.query.ts` / `auth.mutation.ts` |
| 유틸                  | kebab-case + `.util.ts`                      | `format.util.ts`                     |
| 타입                  | kebab-case + `.type.ts`                      | `common.type.ts`                     |
| 상수                  | kebab-case + `.constant.ts`                  | `api.constant.ts`                    |
| 스토어                | kebab-case + `.store.ts`                     | `auth.store.ts`                      |

- 쿼리/뮤테이션 훅 파일(`*.query.ts` / `*.mutation.ts`)은 파일 상단에 `"use client"`를 선언한다
- **컴포넌트**: 화살표 함수 + `export default` / **훅·유틸·API·타입**: `named export`
- **절대경로**(`@/...`)가 기본 — 같은 슬라이스/폴더 내부는 `./` 상대경로 허용, `../`는 전 레이어 금지
- 상세: [네이밍 규칙](docs/03-naming-conventions/네이밍-규칙-총정리.md)

### 상수는 "사용 범위"로 위치가 갈린다

파일을 만들지 말지가 아니라 **몇 곳이 그 값을 읽느냐**로 정한다. 가능한 가장 낮은 범위에 두고 필요할 때만 올린다.

| 사용 범위                | 위치                                           | 예                                 |
| ------------------------ | ---------------------------------------------- | ---------------------------------- |
| 한 파일 안에서만         | 그 파일 모듈 스코프 (import 아래, 컴포넌트 밖) | 폼 옵션 배열, 최대 글자수, 탭 라벨 |
| 한 슬라이스 안 여러 파일 | 슬라이스 루트 `<도메인>.constant.ts` (flat)    | 슬라이스 전용 기본값               |
| 레이어를 넘거나 "계약"   | `src/shared/constants/`                        | 쿠키명, 라우트, API 경로, 쿼리 키  |

- **컴포넌트 함수 안에 배열·객체 리터럴을 두지 않는다.** 값이 렌더마다 다시 만들어지고, 무엇보다 그 값이 이 컴포넌트에만 묶인 것인지 읽는 사람이 알 수 없다. (React Compiler가 참조 안정성 자체는 처리해 주지만, 상수를 모듈 스코프로 올리는 것은 여전히 범위를 드러내는 규칙이다.) 원시값은 무해하다.
- **"계약"은 사용처가 한 곳이어도 `shared/constants`에 둔다.** 여러 지점이 같은 값을 읽어야만 동작하는 값(쿠키명·라우트·API 경로·쿼리 키)은 복제되면 타입 검사도 lint도 잡지 못하고 런타임에서 조용히 어긋난다. `eslint.config.mjs`의 `noContractLiterals`가 쿠키명·인증 라우트 리터럴을 error로 차단한다 (정본 파일과 테스트는 예외).
- 선제적 `shared` 승격은 안티패턴이다. 슬라이스를 지워도 죽은 상수가 남고 어느 기능 것인지 추적이 안 된다.

---

## Import 순서 (simple-import-sort 자동 정렬)

```tsx
import { useState } from "react"; // 1. React/프레임워크
import { cn, Dialog } from "@itandsy/design-system"; // 2. 외부 라이브러리 (DS 포함 — cn도 DS에서 import)
import { useToggle } from "@/shared/hooks"; // 3. 내부 (shared → entities → features → layouts → app → assets)
import type { Props } from "./Component.type"; // 4. 타입/상대경로
```

---

## Next 16 / React 19 주의점

- **React Compiler가 켜져 있다** ([next.config.mjs](next.config.mjs)의 `reactCompiler: true` + `experimental.turbopackRustReactCompiler: true`). 메모이제이션은 컴파일러가 자동으로 삽입하므로 `useMemo`/`useCallback`/`React.memo`를 **손으로 쓰지 않는다.** 예외적으로 썼다면 왜 컴파일러로 부족한지를 주석으로 남긴다.
  - 컴파일러는 React 규칙을 어긴 컴포넌트를 **조용히 건너뛴다**(빌드는 통과하고 최적화만 사라진다). `eslint.config.mjs`의 `react-hooks/set-state-in-effect`·`react-hooks/refs` 경고를 무시하지 말 것 — 그 경고가 곧 "이 컴포넌트는 최적화를 못 받는다"는 신호다.
  - Rust 포트(`turbopackRustReactCompiler`)는 아직 experimental이다. 컴파일러 관련 이상이 보이면 그 줄만 지워 Babel 경로로 되돌리고 `pnpm add -D babel-plugin-react-compiler`를 설치한다.
  - **기존 `shared/hooks`의 `useCallback`/`useMemo`는 컴파일러 도입(2026-08-21) 이전 코드다.** 컴파일러는 수동 메모이제이션을 제거하지 않으므로 그대로 두어도 동작하며, 반환값 참조 안정성이 소비자 effect의 전제라 일괄 제거는 동작 변경이 된다. 손대는 김에 걷어내는 것은 괜찮지만, 그때는 그 훅의 소비자 effect가 함께 검증돼야 한다. **새로 쓰는 코드에는 넣지 않는다.**
- **서버 API는 async**: `cookies()`·`headers()`·`params`·`searchParams`는 `await` 필요 ([cookie-server.util.ts](src/shared/utils/cookie-server.util.ts) 참고)
- **번들러는 Turbopack**(기본) — webpack 커스터마이징 대신 [next.config.mjs](next.config.mjs)의 `turbopack.rules` 사용 (SVGR 등)
- 컴포넌트는 기본 Server Component — 훅/이벤트/브라우저 API 쓰면 `'use client'`
- 토스트는 루트에 `<Toaster />` 1회, 테마 FOUC 방지는 `<head>`의 `<ThemeScript />`

---

## 환경 변수 — `process.env` 직접 접근 금지

애플리케이션 코드는 `process.env`를 직접 읽지 않는다. [env.ts](src/shared/config/env.ts)의 Zod 스키마를 거쳐 `env.<KEY>`로 읽는다.

```ts
import { env } from "@/shared/config";

const base = env.NEXT_PUBLIC_API_BASE_URL; // ✅
const base = process.env.NEXT_PUBLIC_API_BASE_URL; // ❌ 오타가 런타임까지 간다
```

- **검증 정책**: 미설정은 기본값으로 통과, **형식 오류는 프로덕션에서 빌드 실패**. (`.env.local` 없는 새 클론에서도 프리렌더가 통과해야 하므로 미설정에는 throw하지 않는다)
- **서버 전용 변수**는 [server-env.ts](src/shared/config/server-env.ts)에 둔다. `server-only`를 import하므로 클라이언트가 끌어오면 빌드가 깨진다. **`@/shared/config` 배럴에 re-export 금지.**
- 새 변수를 추가하면 `env.ts` 스키마 · `.env.example` · README 환경 변수 표를 **같은 턴에** 함께 갱신한다.
- 상세: [환경 변수 관리](docs/07-nextjs-specific/환경-변수.md)

---

## 데이터 페칭 — 브라우저와 서버는 경로가 다르다

| 실행 위치                        | 쓰는 것                                                           | 이유                                        |
| -------------------------------- | ----------------------------------------------------------------- | ------------------------------------------- |
| Client Component · 훅            | `axiosInstance` ([axios.ts](src/shared/lib/axios.ts))             | 401 자동 갱신·대기열·쿠키 토큰 부착         |
| Server Component · Route Handler | `serverFetch` ([server-fetch.ts](src/shared/lib/server-fetch.ts)) | 절대 URL 확정 + `await cookies()` 토큰 부착 |

`axiosInstance`를 서버에서 호출하면 상대 baseURL 때문에 `ERR_INVALID_URL`이 나고 토큰도 비어 401이 된다. 반대로 `serverFetch`는 `server-only`라 클라이언트에서 import하면 빌드가 깨진다. `@/shared/lib` 배럴에는 **의도적으로 제외**돼 있으므로 직접 경로로 import한다.

`serverFetch`에는 401 자동 갱신이 **없다**. 서버에는 쿠키를 다시 굽거나 하드 내비게이션할 방법이 없어, 인증 리다이렉트는 [proxy.ts](src/proxy.ts)가 요청 진입 시점에 처리한다.

---

## 테스트

Vitest(jsdom) + Testing Library. 네트워크는 **MSW가 경계에서 가로챈다.**

| 항목      | 규칙                                                              |
| --------- | ----------------------------------------------------------------- |
| 위치      | 대상 파일과 같은 디렉토리의 `__tests__/` 폴더                     |
| 파일명    | `ComponentName.test.tsx` / `hook-name.test.ts`                    |
| 블록 문구 | `describe`/`it`을 **한국어**로 작성                               |
| 검증 대상 | 클래스명·내부 구조가 아니라 사용자가 보는 것 (역할·문구·상호작용) |

- **axios·API 함수를 `vi.mock`으로 스텁하지 않는다.** 인터셉터·인증 헤더·응답 봉투 해제가 통째로 우회돼, 정작 깨지기 쉬운 코드가 검증에서 빠진다. MSW로 응답을 제어한다.
- 기본 핸들러 정본은 [handlers.ts](src/mocks/handlers.ts) 하나다. 개별 테스트를 위해 이 파일을 고치지 말고 그 테스트에서만 `server.use(...)`로 덮어쓴다.
- `onUnhandledRequest: "error"`라 **핸들러 없는 요청은 테스트를 실패시킨다.** 새 엔드포인트를 호출하는 코드를 추가하면 핸들러도 함께 추가한다.
- 테스트 파일은 ESLint에서 파일명·export 형태·레이어 의존성 규칙이 완화된다(배열 마지막 블록). `../` 상대경로 금지만 유지된다.
- 상세: [테스트 가이드](docs/14-testing/테스트-가이드.md)

---

## 명령어

```bash
pnpm install        # 의존성 설치 (최초 시 sharp·unrs-resolver 빌드 승인 — pnpm-workspace.yaml에 설정됨)
pnpm dev            # 개발 서버 (Turbopack)
pnpm build          # 프로덕션 빌드
pnpm lint           # ESLint (eslint .)
pnpm type-check     # tsc --noEmit + optional 프로그램까지 검사 (type-check:optional = tsc -p optional/tsconfig.json --noEmit)
pnpm format         # Prettier
pnpm test           # 테스트 1회 실행 (Vitest — CI가 쓰는 명령)
pnpm test:watch     # 테스트 감시 모드
pnpm test:coverage  # 커버리지 리포트 (coverage/)
pnpm validate:docs  # 문서 ↔ 실물 드리프트 검사
```

---

## CI 자동 코드 리뷰 — claude-code-action

PR이 열리거나 갱신되면 [claude-review.yml](.github/workflows/claude-review.yml)이 `anthropics/claude-code-action@v1`로 리뷰를 단다. 인증은 Claude Max 구독의 OAuth 토큰(`CLAUDE_CODE_OAUTH_TOKEN` Secret)을 쓰므로 모델 사용료가 따로 나가지 않는다. 액션이 base 브랜치에서 `CLAUDE.md`와 `.claude/`를 복원해 주입하므로, 이 파일의 규약이 곧 CI 리뷰의 기준이 된다.

**액션 경로는 정식 리뷰 객체를 만들지 못한다.** 글로벌 규약은 `POST /pulls/<n>/reviews`에 `event: "COMMENT"`로 인라인 코멘트를 일괄 제출하는 것을 정본으로 삼지만, 액션은 GitHub review 객체를 생성할 수 없어(`docs/capabilities-and-limitations.md`의 "Submit PR Reviews") **개별 인라인 코멘트 + 총평 코멘트 한 건**으로 대체한다. 사람이 `/review`로 리뷰할 때는 기존 정본(reviews API 일괄 제출)을 그대로 쓴다.

| 항목                                              | 이유                                                                                                                                                  |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `classify_inline_comments: "false"`               | 분류 스텝(`action.yml` 431~439행)이 `ANTHROPIC_API_KEY`만 받는다. OAuth 경로에는 키가 없어 켜 두면 키 없이 도는 스텝이 된다                           |
| 의존성 설치 스텝 없음                             | `node_modules`가 없어야 [stop-gate.js](.claude/hooks/stop-gate.js)가 즉시 통과한다. 설치하면 그 훅이 `npm`/`npx`를 부르는데 이 저장소는 pnpm 전용이다 |
| `paths` 필터                                      | Dependabot PR은 `package.json`·`pnpm-lock.yaml`만 건드려 필터에서 빠진다. 액션의 `allowed_bots` 기본값이 빈 문자열이라 봇 기동도 애초에 차단된다      |
| `concurrency` · `timeout-minutes` · `--max-turns` | private 저장소는 Actions 분이 과금되고, 모델 응답 대기 시간이 그대로 과금 시간이다                                                                    |

### 이 보일러플레이트를 복제한 프로젝트가 할 일

워크플로우 파일은 복제되지만 **Secret은 복제되지 않는다.** 새 저장소마다 아래 두 가지가 필요하다.

1. [Claude GitHub App](https://github.com/apps/claude)을 그 저장소에 설치 (저장소 admin 권한 필요)
2. `CLAUDE_CODE_OAUTH_TOKEN`을 저장소 Secret으로 등록 — 로컬에서 `claude setup-token`을 돌려 받은 토큰을 `gh secret set CLAUDE_CODE_OAUTH_TOKEN`에 붙여넣는다

터미널에서 `claude`를 열고 `/install-github-app`을 돌리면 위 두 가지를 한 번에 처리한다.

**Secret이 없으면 잡이 인증에 실패해 PR에 빨간 체크가 뜬다.** 리뷰를 쓰지 않을 프로젝트라면 이 워크플로우 파일을 지우는 편이 낫다.

두 가지 운영 제약이 있다. 첫째, `claude setup-token`이 발급하는 토큰은 **1년짜리**라 만료 시 저장소마다 다시 등록해야 한다. 둘째, 이 토큰은 발급한 사람의 구독에 묶여 있어 그 저장소의 CI 리뷰가 **그 사람의 구독 사용량**을 소모한다. 조직 Secret 하나로 전 저장소에 공급하는 방법은 GitHub 조직 owner만 만들 수 있고, Anthropic 공식 문서는 저장소를 넘어 공유하는 시크릿에는 OAuth 토큰 대신 Console API 키를 쓰라고 권한다(같은 이유 — 토큰이 개인 구독에 묶인다).

---

## 문서 인덱스

- [docs/00-README.md](docs/00-README.md) — 전체 문서 목록

| 상황                     | 참고 문서                                                                   |
| ------------------------ | --------------------------------------------------------------------------- |
| DS 컴포넌트/API/셋업     | [디자인 시스템 가이드](docs/09-libraries/optional/itandsy-design-system.md) |
| Tailwind v4 + 토큰       | [Tailwind CSS 가이드](docs/06-code-style/Tailwind-CSS-가이드.md)            |
| 폴더/레이어 구조         | [폴더 구조](docs/02-architecture/폴더-구조.md)                              |
| 서버/클라 컴포넌트       | [Server vs Client](docs/07-nextjs-specific/Server-vs-Client-Component.md)   |
| 상태관리 (Query/Zustand) | [TanStack Query](docs/08-state-management/TanStack-Query-사용법.md)         |
| 테스트·목킹              | [테스트 가이드](docs/14-testing/테스트-가이드.md)                           |
| 환경 변수 (Zod 스키마)   | [환경 변수 관리](docs/07-nextjs-specific/환경-변수.md)                      |

---

## 프로젝트 루브릭

`/maintain`이 이 섹션을 읽어 기본 검증에 더해 아래를 검사한다. **기계로 판정 가능한 항목만** 둔다 (주관적 기준은 넣지 않는다).

| 항목                                  | 기준                                 | 검사 방법                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| lint                                  | 에러 0건                             | `pnpm lint`                                                                                                                                                                                                                                                                                                                                                                                                               |
| 타입                                  | 에러 0건 (앱 + optional 두 프로그램) | `pnpm type-check`                                                                                                                                                                                                                                                                                                                                                                                                         |
| 포맷                                  | 통과                                 | `pnpm format:check`                                                                                                                                                                                                                                                                                                                                                                                                       |
| 테스트                                | 실패 0건                             | `pnpm test` (Vitest — 네트워크는 MSW가 가로챈다)                                                                                                                                                                                                                                                                                                                                                                          |
| 프로덕션의 `@/mocks` import           | 0건                                  | shared·entities·features·layouts에서 `@/mocks` 검색 — `eslint.config.mjs`의 `noMocksImport`가 error로 차단                                                                                                                                                                                                                                                                                                                |
| 계약 리터럴 하드코딩                  | 0건                                  | 쿠키명·인증 라우트를 정본 상수 밖에서 리터럴로 쓴 곳 — `eslint.config.mjs`의 `noContractLiterals`가 error로 차단                                                                                                                                                                                                                                                                                                          |
| `dark:` 클래스                        | 0건                                  | `src/`에서 `dark:` 유틸 검색 — `.claude/hooks/quality-check.js`가 exit 2로 차단                                                                                                                                                                                                                                                                                                                                           |
| DS `negative` + `FieldErrorText` 병기 | 0건                                  | 같은 필드 그룹에 둘 다 쓰인 곳 검색 — `.claude/hooks/quality-check.js`가 exit 2로 차단                                                                                                                                                                                                                                                                                                                                    |
| docs 정합                             | `pnpm validate:docs` 에러 0건        | `node scripts/validate-docs.mjs` — styles.css `layer(itandsy)` 표기·폐기 구조 서술·commands/agents npm 표기·DoD 공통 3중 복제 대조·글로벌 하네스 경로(`~/.claude/…`) 오염·문서 코드 예제의 계약 리터럴(쿼리·하위 경로 변종 포함)·서버 페칭 정본(serverFetch) 우회 예제·README ↔ package.json(기술 스택 표 패키지 실재·버전 사본 금지, 스크립트 표 양방향) 대조·전 문서의 의존성 버전 사본(JSON 의존성 줄·괄호·`pkg@버전`) |
| stop-gate 훅 동기화                   | 글로벌 사본과 shasum 일치            | `shasum .claude/hooks/stop-gate.js ~/.claude/hooks/stop-gate.js`                                                                                                                                                                                                                                                                                                                                                          |
| 하네스 사본 동기화                    | 아래 "동기화 대상"만 shasum 일치     | `.claude/workflows/{build-feature,review-and-fix}.js` ↔ `~/.claude/templates/workflows/`, `.claude/commands/{build-feature,review-loop}.md` ↔ `~/.claude/commands/`, `.claude/loop.md` ↔ `~/.claude/loop.md`                                                                                                                                                                                                              |

**동기화 대상에서 제외 (pnpm 전용 의도적 커스텀)** — 아래 파일들은 글로벌 사본과 **일부러 다르다**. 글로벌 원본은 npm 프로젝트에서도 돌아야 해서 npm/npx 표기를 쓰지만, 이 저장소는 `.claude/settings.json`이 `Bash(npm:*)`을 deny하므로 그대로 두면 무인 루프가 실행되지 못한다. shasum 불일치를 드리프트로 오인해 글로벌 사본으로 덮어쓰지 말 것.

| 파일                                     | 커스텀 내용                                                |
| ---------------------------------------- | ---------------------------------------------------------- |
| `.claude/commands/maintain.md`           | 루브릭·절차의 검증 명령을 `pnpm`/`pnpm exec`로 고정        |
| `.claude/workflows/implement-feature.js` | checker 게이트 프롬프트의 검증 명령 예시를 `pnpm`으로 고정 |
| `.claude/agents/checker.md`              | 검증 명령을 `pnpm`/`pnpm exec`로 고정                      |
| `.claude/agents/test-writer.md`          | 검증 명령을 `pnpm`/`pnpm exec`로 고정                      |

### agents 동기화 계약 (.claude/agents/)

`.claude/agents/`는 글로벌 사본(`~/.claude/agents/`)과 shasum 일치를 요구하지 않는다. 파일별 계약이 다르므로 드리프트로 오인해 덮어쓰지 말 것.

| 파일                            | 계약                                                                                                                         |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `code-reviewer.md`              | 글로벌 = 일반 폴백 / 프로젝트 = 실물 보정(이 저장소의 실제 구조·명령 기준)의 **의도적 분화** — 글로벌 사본으로 덮어쓰기 금지 |
| `smoke.md`                      | 현재 글로벌과 동일(2026-08-21 일반 교정 역이식 완료) — 프로젝트 보정이 생기면 code-reviewer처럼 분화 허용                    |
| `checker.md` · `test-writer.md` | 검증 명령을 `pnpm`/`pnpm exec`로 고정한 pnpm 커스텀 (위 제외 표와 동일) — 글로벌 사본으로 덮어쓰기 금지                      |

---

## 반복되는 실수

### 동기화 검사로 사본을 지키다 자동화 봇과 충돌 (2026-09-08)

**① 무엇을 틀렸나** — 같은 커밋(2026-08-21)에서 [dependabot.yml](.github/dependabot.yml)(봇이 `package.json`을 갱신)과 검사 F(README 버전 표 ↔ `package.json` 문자 단위 대조)를 함께 넣었다. Dependabot은 `package.json`만 고치므로 버전이 바뀌는 npm PR 5건 중 4건이 CI에서 떨어졌고, 그중 3건은 코드가 아니라 README 한 줄 때문이었다. next 16.3.4 PR(16.3.3의 Critical 보안 패치 포함)이 그렇게 막혔고, 진짜 깨진 PR(eslint 9→10이 lint 로딩을 죽임)과 문서만 어긋난 PR이 같은 빨간불로 보여 CI 신호가 죽었다. 아울러 `ignore`가 next·eslint-config-next의 메이저만 막아 eslint 10·vitest 5·actions v7 메이저가 그대로 PR로 들어왔다.

**② 왜 그랬나** — "사본은 드리프트하니 동기화 검사로 지키자"까지만 생각하고 **원본을 누가 바꾸는가**를 보지 않았다. 사람이 바꾸는 원본이면 "같은 턴에 사본을 고쳐라"는 규율이 통하지만, 봇이 바꾸는 원본의 사본은 봇이 따라올 수 없어 검사가 곧 차단이 된다. 사본을 지키는 검사보다 **사본을 없애는 것**이 먼저였다. 메이저 누락은 "next는 메이저를 수동으로"라는 개별 예외를 두면서, 그 판단 근거(메이저는 계약이 바뀐다)가 다른 모든 패키지에 똑같이 적용된다는 것을 일반화하지 않은 결과다.

**③ 재발 방지 장치** — (a) README 기술 스택 표에서 `버전` 열을 제거하고 `package.json` 링크로 대체했다. 검사 F는 "버전 일치"가 아니라 **"버전 문자열이 표에 존재하면 위반"** + 패키지 실재 + 스크립트 표 양방향으로 바꿨다([scripts/validate-docs.mjs](scripts/validate-docs.mjs), 회귀 테스트 동반). checker가 같은 유형의 사본을 README 밖 docs 2곳(axios 괄호 표기·DS 설치 예제)에서 더 찾아, **전 문서의 의존성 버전 사본 검출**(JSON 의존성 줄·괄호 버전·`pkg@버전` 세 형태, F-3)을 함께 승격했다. (b) `dependabot.yml`에 npm·github-actions 양쪽 `dependency-name: "*"` + `semver-major` ignore를 넣어 메이저는 PR로 오지 않게 했다. (c) 판단 기준을 추가한다 — **봇·생성기가 갱신하는 파일(`package.json`·lockfile·생성 코드)의 내용을 문서에 복사하지 않는다.** 필요한 것은 링크다. 복사가 불가피하면 검사가 아니라 생성으로 동기화한다.

### 실물에 신설한 정본을 문서가 따라오지 않음 — serverFetch (2026-08-21)

**① 무엇을 틀렸나** — `shared/lib/server-fetch.ts`(`serverFetch`)를 신설하고 CLAUDE.md의 데이터 페칭 표에 "Server Component·Route Handler는 serverFetch"라고 못박았으나, **서버 페칭을 실제로 가르치는 문서 9곳**은 여전히 `getCookieServer` + `fetch` 수동 조합을 정본으로 시연하고 있었다. 복사해 쓰는 사람은 절대 URL 확정·토큰 부착·`ApiResponse` 봉투 해제를 매번 손으로 다시 만들게 된다. `useInfiniteScroll`도 같은 유형이다 — 문서 예제가 실물에 없는 `onIntersect` 옵션을 넘겨, 그대로 복사하면 타입 에러가 났다.

**② 왜 그랬나** — 새 모듈을 **추가**하는 변경을 "기존 서술을 건드리지 않는 순증"으로 판단했다. 그러나 정본을 신설한다는 것은 **기존 정본을 폐기한다**는 뜻이고, 폐기된 패턴은 그것을 가르치던 문서에 그대로 남는다. `shared/`에 새 진입점을 만들 때는 "무엇을 대체하는가"를 먼저 적고 그 패턴을 쓰는 문서를 전수 grep해야 했다. 문서가 코드를 복사해 둔 경우(globals.css·package.json 사례)뿐 아니라 **패턴을 서술만 하는 경우에도** 같은 드리프트가 난다는 점을 놓쳤다.

**③ 재발 방지 장치** — [scripts/validate-docs.mjs](scripts/validate-docs.mjs)의 **검사 H**로 승격했다. 표적은 결함 문구가 아니라 그 패턴이 반드시 포함하는 **호출 조합**(같은 코드펜스 안의 `getCookieServer(` + `fetch(`)이며, `❌` 반례 블록은 제외한다. 아울러 **검사 G의 라우트 정규식이 정확 일치(`"/login"`)라 `redirect("/login?error=no_token")` 같은 변종을 놓치던 빈틈**을 함께 메웠다(뒤에 `/`·`?`·`#`가 붙는 경우까지 탐지 — 마크다운 인라인 코드 스팬과 구분되도록 백틱은 제외). `pnpm validate:docs`가 CI와 `/maintain` 루브릭에서 매번 실행된다.

### README가 package.json 사본을 든 채 갱신되지 않음 (2026-08-21)

**① 무엇을 틀렸나** — README "기술 스택" 표가 `package.json` 의존성 버전의 사본인데, 의존성이 올라가는 동안 표가 따라가지 않아 7행(Next·React·TanStack Query·Zustand·axios·RHF/Zod·Tailwind)이 실물과 어긋난 채 남아 있었다. "스크립트" 표에도 CI와 `/maintain`이 매번 실행하는 `pnpm validate:docs`가 빠져 있었다.

**② 왜 그랬나** — 의존성 갱신을 "package.json 한 파일만 바뀌는 국소 변경"으로 판단했다. 그러나 README는 그 내용을 **표 형태로 복제**해 두고 있었고, 복제본은 원본이 바뀌어도 조용히 남는다. 사본이 어디에 있는지 확인하지 않고 변경 범위를 산정한 것이 틀린 판단이다 — 앞선 `globals.css` 사례와 같은 유형이 다른 파일에서 재발한 것이다.

**③ 재발 방지 장치** — [scripts/validate-docs.mjs](scripts/validate-docs.mjs)의 **검사 F**로 승격했다. README 기술 스택 표의 `패키지` 열(백틱 패키지명)과 `버전` 열을 `package.json` 의존성 범위와 문자 단위로 대조하고, "스크립트" 표와 `package.json` scripts를 **양방향**으로 대조한다(문서에만 있는 명령, package.json에만 있는 명령 둘 다 위반). 표적을 낡은 버전 문자열이 아니라 **사본이 반드시 포함하는 불변 표식**(백틱 패키지명·`` `pnpm <script>` ``)으로 잡아 문구가 다른 변종까지 잡는다. `pnpm validate:docs`가 CI와 `/maintain` 루브릭에서 매번 실행된다. **(2026-09-08 개정)** 버전 열의 문자 단위 대조는 Dependabot과 충돌해 폐기했다 — 위 「동기화 검사로 사본을 지키다 자동화 봇과 충돌」 참조. 지금의 검사 F는 패키지 실재와 버전 사본 부재를 본다.

### 코드 변경 후 문서를 함께 갱신하지 않음 (2026-08-05)

**① 무엇을 틀렸나** — [globals.css](src/app/globals.css)에서 DS `fonts.css` import를 제거하고 `@layer theme, base, components, itandsy, utilities;` 선언 + `styles.css`의 `layer(itandsy)` 격리를 도입했으나, 그 내용을 복사해 두고 있던 문서를 함께 고치지 않았다. 감사 시점에 CLAUDE.md·README·[폴더 구조](docs/02-architecture/폴더-구조.md)·`.claude/skills/tailwind-css-patterns/`가 "정본 4-import(fonts → tailwindcss → theme → styles)" 서술을 그대로 유지해 실물과 모순됐다.

**② 왜 그랬나** — CSS 진입점 수정을 "런타임 동작만 바꾸는 국소 변경"으로 판단해 문서 파급 범위를 좁게 잡았다. 그러나 `globals.css`는 이 저장소에서 토큰 배선의 정본이라 CLAUDE.md와 스킬 문서가 그 블록을 **그대로 복사**해 두고 있었다. 복사본이 어디에 몇 개 있는지 확인하지 않은 채 변경 범위를 산정한 것이 틀린 판단이다.

**③ 재발 방지 장치** — (a) `globals.css`·`package.json`·`eslint.config.mjs`·`.prettierrc.json`처럼 **문서가 내용을 복사해 두는 파일**을 고칠 때는, 같은 턴에 저장소 전체를 grep해 복사본을 모두 갱신한 뒤 완료를 선언한다. grep 표적은 결함 표식(예: "4-import")이 아니라 **사본이 반드시 포함하는 불변 표식**(예: DS `styles.css`의 import 구문 자체)으로 잡는다 — 결함 표현을 검색하면 그 표현을 쓴 사본만 잡히고 다른 문구의 변종은 남는다. 이 중 기계로 판정 가능해진 유형은 `pnpm validate:docs`([scripts/validate-docs.mjs](scripts/validate-docs.mjs))로 승격돼 있다. (b) 하네스 스크립트 드리프트는 위 `## 프로젝트 루브릭`의 shasum 일치 항목으로 `/maintain`이 매 루프 검사한다.

### checker 서브에이전트가 저장소 파일을 수정 (2026-08-21)

**① 무엇을 틀렸나** — 상수 리팩토링 검증에 checker 워크플로우를 3회 돌렸다. 프롬프트에 "**판정만 한다 — 수정 제안이나 코드 작성 금지**"를 명시했는데도, 3회차 에이전트가 문서 14개를 실제로 수정했다. 그 결과 같은 턴에 넣어 둔 문서 수정 12곳 중 6곳이 다른 코드로 대체됐다. 사용자의 미커밋 작업이 70개 파일 있는 상태였고 백업이 없어 **되돌릴 수 없었다**(git으로 되돌리면 사용자 작업분까지 날아간다).

**② 왜 그랬나** — "판정만 하라"를 **텍스트 지시로만** 걸고 도구는 제한하지 않았다. `Workflow`의 `agent()`는 기본 서브에이전트 타입을 쓰므로 Edit/Write를 그대로 갖는다. 프롬프트는 규율이고 도구 목록은 강제인데, 강제 없이 규율에만 의존한 것이 틀린 판단이다. 게다가 검증 축에 "실제로 실행해 확인하라", "임시 파일을 만들어 시험하라"를 넣어 **쓰기를 유도**해 놓고 "수정 금지"를 함께 요구했다 — 서로 모순되는 지시였다.

**③ 재발 방지 장치** — (a) 판정 전용 에이전트는 `agentType: "checker"`를 명시한다. [.claude/agents/checker.md](.claude/agents/checker.md)의 도구 목록이 `Read, Grep, Glob, Bash`로 제한돼 Edit/Write가 애초에 없다. 프롬프트 문구가 아니라 **도구 목록으로 강제**한다. (b) 검증 축에 실행·프로브가 필요하면 "임시 파일은 스크래치패드에만 만들고 저장소에는 쓰지 말 것"을 명시하고, 저장소 쓰기가 꼭 필요한 검증은 에이전트에 맡기지 말고 직접 수행한다. (c) 미커밋 변경이 있는 저장소에서 검증 에이전트를 돌리기 전에 대상 파일을 스크래치패드에 백업한다.

### 계약값을 리터럴로 복제하고 주석으로 동기화를 위임 (2026-08-21)

**① 무엇을 틀렸나** — 인증 쿠키 이름(`webAccessToken` 등)이 `shared/constants`에 정본 없이 프로덕션 15개 지점에 리터럴로 흩어져 있었다. [server-fetch.ts](src/shared/lib/server-fetch.ts)는 파일 사설 상수를 만들고 `/** … cookie.util.ts·proxy.ts·axios.ts와 같은 값을 유지한다. */`라는 주석으로 **사람의 수동 동기화에 위임**했다. 문서(README·프록시.md)도 "쿠키 이름은 cookie.util.ts의 키와 맞춰야 합니다"라고 같은 위임을 지시했다. 동시에 `ROUTES` 정본은 존재했지만 소비자가 `sitemap.ts` 하나뿐이었고, `proxy.ts`·`robots.ts`·`axios.ts`는 `/login`을 각자 리터럴로 들고 있었다.

**② 왜 그랬나** — "값이 한 파일 안에서만 참조되면 모듈 스코프에 둔다"는 규칙을 **선언 위치만 보고** 적용한 것이 틀린 판단이다. `ACCESS_TOKEN_COOKIE`는 그 파일 안에서만 참조되므로 규칙을 지킨 것처럼 보이지만, 판단 기준은 상수의 참조 횟수가 아니라 **리터럴 값 자체가 몇 개 지점에 존재하느냐**다. 값이 복제된 순간 그것은 파일 전용 상수가 아니라 레이어를 넘는 계약이다. 게다가 이 유형은 어떤 게이트도 잡지 못한다 — 타입은 둘 다 `string`이고, lint는 문자열 내용을 보지 않으며, 테스트는 두 곳을 동시에 틀리게 바꾸면 통과한다.

**③ 재발 방지 장치** — (a) `src/shared/constants/auth.constant.ts`에 `AUTH_COOKIE_KEYS`·`AUTH_REDIRECT_PARAM` 정본을 신설하고 15개 지점을 배선했다. (b) 기계 검사로 승격했다 — `eslint.config.mjs`의 `noContractLiterals`가 쿠키명·인증 라우트 리터럴을 `no-restricted-syntax`로 차단한다. **flat config는 같은 규칙을 통째로 대체하므로**, `noParentRelativeImport`와 마찬가지로 `no-restricted-syntax`를 재정의하는 모든 오버라이드에 `...noContractLiterals`를 함께 나열해야 한다 (베이스 블록만 두면 export 형태 규칙이 있는 파일에서 계약 검사가 조용히 사라진다). (c) 위 `## 네이밍 규칙`에 "상수는 사용 범위로 위치가 갈린다" 절을 추가해 판단 기준을 **참조 횟수가 아니라 리터럴 값의 분포**로 명시했다. (d) **규칙과 교재를 함께 묶었다** — lint 규칙만 만들고 문서를 두면 문서 예제가 "차단되는 패턴을 정답으로 가르치는" 모순이 생긴다(실제로 12곳이 그랬다). [validate-docs.mjs](scripts/validate-docs.mjs)의 **검사 G**가 모든 `.md` 코드펜스 **안**에서 계약 리터럴을 잡는다. 코드펜스 밖 산문은 제외한다 — 런타임 쿠키의 실제 이름을 서술하는 것은 정당하다. 정본을 정의하는 줄(`ACCESS_TOKEN: "webAccessToken"`)과 ❌ 안티패턴 예제도 예외다.

### 감사 표적 문자열 고정으로 드리프트 변종 미검출 (2026-08-21)

**① 무엇을 틀렸나** — 앞선 수복에서 "4-import" 같은 **결함 문자열**을 grep 표적으로 삼아 문서 사본을 정리했는데, 그 문자열을 쓰지 않은 변종 — `layer(itandsy)` 없는 `styles.css` import 블록, entities가 빠진 4계층 구조 서술, 세그먼트 딥임포트 경로, 커맨드·에이전트의 npm/npx 표기, DoD 공통 섹션 3중 복제의 불일치 — 이 문서 곳곳에 남아 다음 감사에서야 발견됐다.

**② 왜 그랬나** — 결함의 "표현"을 검색하면 그 표현을 쓴 사본만 잡힌다는 것을 간과했다. 드리프트는 같은 결함을 다른 문구로 담으므로, 표적은 결함 표식이 아니라 사본이 반드시 포함하는 **불변 표식**(import 구문·구조 화살표 문자열 등)이어야 전수 검출이 된다.

**③ 재발 방지 장치** — 기계 판정 가능한 유형을 [scripts/validate-docs.mjs](scripts/validate-docs.mjs)로 승격했다: ⓐ styles.css import의 `layer(itandsy)` 누락(앞뒤 3줄 내 ❌ 안티 예제만 허용) ⓑ 폐기 4계층 서술·세그먼트 딥임포트 경로 ⓒ commands/agents의 npm/npx 표기 ⓓ design/logic/connect-api의 DoD 공통 섹션 3중 복제 문자 대조. `pnpm validate:docs`가 CI([ci.yml](.github/workflows/ci.yml))와 `/maintain` 루브릭에서 매번 실행된다.

**④ 재발 (2026-08-21, 같은 날)** — 위 교훈을 적어 둔 채로 같은 실수를 검사기 안에서 반복했다. 새로 만든 **검사 G**의 코드펜스 판별을 `startsWith("```")`로 구현해, 열 0이 아닌 **들여쓴 펜스**(목록 항목 아래 2~3칸)를 통째로 놓쳤다. 하필 이 저장소에서 가장 많이 복사되는 [CLAUDE.md](CLAUDE.md)·[README.md](README.md)와 [환경-변수.md](docs/07-nextjs-specific/환경-변수.md)가 들여쓴 펜스를 쓰고 있어, 그 블록의 위반은 침묵 통과했다 — 검사가 없는 것보다 나쁜 거짓 안심이다.

원인은 "부주의"가 아니다. **검사기를 만들고 프로브로 검증까지 했지만, 프로브를 내가 가정한 표적 형태(열 0 펜스)로만 작성했다.** 검증이 가정을 넘어서지 못하면 사각지대를 스스로 재현할 수 없다. 표적이 "문자열"이 아니라 "문법 요소"(코드펜스·경로·import)일 때는 **규격(CommonMark 등)을 확인하고 변종을 프로브에 명시적으로 포함**해야 한다.

장치: 파서를 CommonMark 규격(들여쓰기 0~3칸, ``` 와 ~~~ , 닫는 펜스 길이·info string 규칙)으로 교체하고, **검사기 자신에 회귀 테스트**를 붙였다([scripts/**tests**/validate-docs.test.mjs](scripts/__tests__/validate-docs.test.mjs) 9건 — 들여쓴 펜스·물결 펜스·4백틱 중첩·산문·정본 정의·❌ 예제·유사 경로). [vitest.config.mts](vitest.config.mts)의 `include`를 `scripts/**/__tests__/*.test.mjs`까지 넓혀 `pnpm test`가 함께 돌린다. **문서 게이트가 조용히 약해지면 어떤 게이트도 그것을 잡지 못하므로, 게이트에는 게이트의 테스트가 필요하다.**

### 일괄 치환이 동명이인 경로를 함께 오염시킴 (2026-08-21)

**① 무엇을 틀렸나** — `templates/` 폴더를 `optional/`로 개명하면서 저장소 전체에 `s|templates/|optional/|g`를 돌렸다. 치환 대상에서 `.claude/commands/{build-feature,review-loop}.md`는 글로벌 하네스 경로(`~/.claude/templates/workflows/`)를 갖고 있어 **파일 단위로** 제외했는데, 같은 문자열이 [CLAUDE.md](CLAUDE.md)의 루브릭 표에도 있어 그 경로의 `templates` 세그먼트까지 함께 치환됐다. lint·type-check·기존 docs 검사는 전부 통과했다 — 문서 안의 남의 경로라 어떤 게이트도 보지 않는다.

**② 왜 그랬나** — 제외 단위를 **파일**로 잡은 것이 틀렸다. 보호해야 하는 것은 파일이 아니라 **문자열**(`~/.claude/templates`)이고, 같은 문자열은 어느 파일에나 나타날 수 있다. "하네스 경로를 가진 파일은 저 둘"이라고 추정했을 뿐 실제로 grep해 전수를 확인하지 않았다.

**③ 재발 방지 장치** — (a) 경로 일괄 치환 전에 **보호 대상 문자열을 먼저 전수 grep**해 어느 파일의 몇 번째 줄에 있는지 목록을 만들고, 치환 후 그 목록이 그대로인지 재검증한다. 제외는 파일이 아니라 문자열 단위로 판단한다. (b) 이 유형은 [scripts/validate-docs.mjs](scripts/validate-docs.mjs)의 **검사 E**로 승격했다 — 모든 `.md`에서 `~/.claude/<세그먼트>`가 화이트리스트 밖이면 위반으로 잡는다. `pnpm validate:docs`가 CI와 `/maintain` 루브릭에서 매번 실행된다.
