# CLAUDE.md — 프로젝트 컨텍스트

## 프로젝트 개요

- **프로젝트**: next16-boilerplate

---

## ⭐ 최우선 규칙 — @itandsy/design-system

### 1) 컴포넌트는 DS에서 import (재구현 금지)

> 프로젝트에는 `CommonDialog`([src/shared/ui](src/shared/ui))처럼 DS를 감싼 래퍼가 이미 있다. 새로 만들기 전에 `src/shared/ui`를 먼저 확인. Empty 상태는 `EmptyState`(src/shared/ui)를 쓴다.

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

- **`dark:` 클래스 금지** — 이 프로젝트는 다크모드 미사용이며, 테마 전환은 `dark:`가 아니라 `data-theme` CSS 변수로 한다.
- 여러 클래스는 **`cn()`** 으로 병합한다.
- 브랜드 primary는 주황(`#ff5e00`, Figma `Primary/Normal` — DS 기본값은 바이올렛) — [theme.ts](src/shared/config/theme.ts)의 `customThemeTokens`를 두 경로로 공급한다: ① `ThemeProvider`가 하이드레이션 후 DS 컴포넌트에 적용, ② [layout.tsx](src/app/layout.tsx)가 같은 값을 SSR 시점에 `<html style>` 인라인 CSS 변수로 주입(FOUC 방지). DS `theme.css`가 `@theme inline`이 아니라 일반 `@theme`이라 `bg-primary-normal` 유틸은 `var(--color-primary-normal)`을 참조하고, 인라인 스타일이 `:root`를 이기므로 **유틸리티까지 주황으로 해석된다** — 로컬 `@theme` 재정의는 불필요하다.

- 상세: [Tailwind CSS 가이드](docs/06-code-style/Tailwind-CSS-가이드.md) · [디자인 시스템 가이드](docs/09-libraries/optional/itandsy-design-system.md)

---

## 네이밍 규칙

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

## Next 16 / React 19 주의점

- 컴파일러는 React 규칙을 어긴 컴포넌트를 **조용히 건너뛴다**(빌드는 통과하고 최적화만 사라진다). `eslint.config.mjs`의 `react-hooks/set-state-in-effect`·`react-hooks/refs` 경고를 무시하지 말 것 — 그 경고가 곧 "이 컴포넌트는 최적화를 못 받는다"는 신호다.
- Rust 포트(`turbopackRustReactCompiler`)는 아직 experimental이다. 컴파일러 관련 이상이 보이면 그 줄만 지워 Babel 경로로 되돌리고 `pnpm add -D babel-plugin-react-compiler`를 설치한다.
- **기존 `shared/hooks`의 `useCallback`/`useMemo`는 컴파일러 도입(2026-08-21) 이전 코드다.** 컴파일러는 수동 메모이제이션을 제거하지 않으므로 그대로 두어도 동작하며, 반환값 참조 안정성이 소비자 effect의 전제라 일괄 제거는 동작 변경이 된다. 손대는 김에 걷어내는 것은 괜찮지만, 그때는 그 훅의 소비자 effect가 함께 검증돼야 한다. **새로 쓰는 코드에는 넣지 않는다.**
- 컴포넌트는 기본 Server Component — 훅/이벤트/브라우저 API 쓰면 `'use client'`

---

## 환경 변수 — `process.env` 직접 접근 금지

- 새 변수를 추가하면 `env.ts` 스키마 · `.env.example` · README 환경 변수 표를 **같은 턴에** 함께 갱신한다.
- 상세: [환경 변수 관리](docs/07-nextjs-specific/환경-변수.md)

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
