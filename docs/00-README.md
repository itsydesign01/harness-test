# Next.js 16 Boilerplate 코드 컨벤션 문서

> 📖 이 문서는 주제별로 분리된 문서입니다.
> **각 문서는 150-600줄 이하로 IDE에서 빠르게 로딩됩니다.**

**최종 업데이트**: 2026년 8월 21일
**기술 스택**: Next.js 16 (App Router, Turbopack) + React 19 + TypeScript + TanStack Query v5 + Zustand v5 + axios + Tailwind CSS v4 + @itandsy/design-system + Vitest·Testing Library·MSW + pnpm
(정확한 버전 범위는 [package.json](../package.json)이 정본 — README·docs는 버전을 복사하지 않는다)

> 💡 **이 문서에 대하여**
> 이 문서는 범용 Next.js 16 Boilerplate를 위한 코드 컨벤션입니다.
> 새로운 프로젝트를 시작할 때 이 boilerplate를 복사하여 사용하고, 프로젝트에 맞게 커스터마이징하세요.

> 🔄 **이미 이 보일러플레이트를 복사해 쓰고 있다면** [CHANGELOG](../CHANGELOG.md)를 확인하세요.
> 파생 프로젝트가 직접 손봐야 하는 변경(브레이크포인트·글꼴·레이어 구조 등)을 따로 모아 두었습니다.

---

## 🎯 빠른 시작

### 신입 개발자라면?

1. [팀원 환경 설정](./01-onboarding/팀원-환경-설정.md) - 도구 설치, DS 사이드 저장소, Claude Code 하네스
2. [신입 개발자 가이드](./01-onboarding/신입-개발자-가이드.md) - 읽는 순서, 용어 정리
3. [Quick Start (5분)](./01-onboarding/Quick-Start.md) - 핵심만 빠르게 파악
4. [복사용 템플릿](./01-onboarding/복사용-템플릿.md) - 즉시 사용 가능한 코드 템플릿

### 구조를 이해하고 싶다면?

- [폴더 구조](./02-architecture/폴더-구조.md)
- [App Router 구조](./02-architecture/App-Router-구조.md)
- [레이어 의존성 규칙](./02-architecture/레이어-의존성.md)

### 코드를 작성하려면?

- [네이밍 규칙 총정리](./03-naming-conventions/네이밍-규칙-총정리.md)
- [컴포넌트 구조](./06-code-style/컴포넌트-구조.md)
- [TSDoc 작성 규칙](./05-documentation/TSDoc-작성-규칙.md)

---

## 📚 전체 문서 목록

### 01. 온보딩 & 시작하기 ⭐

- [팀원 환경 설정](./01-onboarding/팀원-환경-설정.md) - 도구 설치, DS 사이드 저장소, Claude Code 하네스 첫 실행
- [신입 개발자 가이드](./01-onboarding/신입-개발자-가이드.md) - 처음 시작하는 분들을 위한 필독 가이드
- [Quick Start (5분 요약)](./01-onboarding/Quick-Start.md) - 5분만에 핵심 파악
- [복사용 템플릿](./01-onboarding/복사용-템플릿.md) - 컴포넌트, 훅, Query, Mutation 템플릿

### 02. 아키텍처 & 구조

- [폴더 구조](./02-architecture/폴더-구조.md) - 전체 src/ 디렉토리 구조 및 Assets vs Public
- [App Router 레이아웃 구조](./02-architecture/App-Router-구조.md) - Next.js 16 App Router 패턴 (async request API)
- [Hooks 폴더 구조 규칙](./02-architecture/Hooks-폴더-구조.md) - Query/Mutation/Custom 훅 조직화
- [레이어 의존성 규칙](./02-architecture/레이어-의존성.md) - app → layouts → features → entities → shared

### 03. 네이밍 규칙

- [네이밍 규칙 총정리](./03-naming-conventions/네이밍-규칙-총정리.md) ⭐ - 모든 네이밍 규칙 한눈에
- [API 네이밍 규칙](./03-naming-conventions/API-네이밍.md) - API 함수 및 타입 네이밍
- [TanStack Query 네이밍](./03-naming-conventions/TanStack-Query-네이밍.md) - Query/Mutation 훅 및 Query Keys
- [이벤트 핸들러 네이밍](./03-naming-conventions/이벤트-핸들러-네이밍.md) - handle/on 패턴

### 04. 타입 시스템

- [타입 작성 규칙](./04-type-system/타입-작성-규칙.md) - Interface vs Type, Props 분리
- [타입 파일 구조](./04-type-system/타입-파일-구조.md) - 컴포넌트/도메인/API 타입 조직화

### 05. 문서화 & 주석 ⭐

- [TSDoc 작성 규칙](./05-documentation/TSDoc-작성-규칙.md) - 컴포넌트, 훅, API TSDoc 가이드
- [주석 작성 원칙](./05-documentation/주석-작성-원칙.md) - 좋은 주석 vs 나쁜 주석

### 06. 코드 스타일

- [컴포넌트 구조](./06-code-style/컴포넌트-구조.md) ⭐ - 컴포넌트 작성 패턴 (React 19: forwardRef 불필요, ref는 일반 prop)
- [Import 순서](./06-code-style/Import-순서.md) - React → 외부 → Shared → Features → Assets
- [Tailwind CSS 가이드](./06-code-style/Tailwind-CSS-가이드.md) - v4 CSS-first, 디자인 토큰 유틸, cn(), `dark:` 금지

### 07. Next.js 특화 규칙

- [Server vs Client Component](./07-nextjs-specific/Server-vs-Client-Component.md) ⭐ - 렌더링 전략 및 최적화
- [렌더링 최적화](./07-nextjs-specific/렌더링-최적화.md) - Streaming, Suspense, Dynamic Import, 메모이제이션
- [환경 변수 관리](./07-nextjs-specific/환경-변수.md) - Zod 스키마 검증(`shared/config/env.ts`), 서버/클라이언트 분리
- [프록시 설정](./07-nextjs-specific/프록시.md) - src/proxy.ts 사용법 (구 middleware.ts 대체)
- [Providers 설정](./07-nextjs-specific/Providers-설정.md) - QueryClient, src/app/providers/Providers.tsx

### 08. 상태 관리

- [Zustand 스토어 작성 규칙](./08-state-management/Zustand-스토어-규칙.md) - 스토어 구조, 미들웨어, 비동기 액션
- [TanStack Query 사용법](./08-state-management/TanStack-Query-사용법.md) - Query/Mutation 패턴

### 09. 라이브러리

- [라이브러리 가이드](./09-libraries/00-README.md) ⭐ - 필수 vs 선택적 라이브러리 구분
- [주요 라이브러리 개요](./09-libraries/주요-라이브러리.md) - TanStack Query, Zustand, axios 기반 API 레이어
- [@itandsy/design-system](./09-libraries/optional/itandsy-design-system.md) - 공통 UI 라이브러리 (토큰, 다크모드, 컴포넌트)
- [피그마 컴포넌트 매핑](./09-libraries/optional/피그마-컴포넌트-매핑.md) - 피그마 ↔ 코드 export 매핑 테이블 (단일 소스)

### 10. 개발 도구

- [ESLint / Prettier 설정](./10-tooling/ESLint-Prettier-설정.md) - ESLint 9 flat config (eslint.config.mjs) + Prettier
- [VS Code 설정](./10-tooling/VS-Code-설정.md) - 추천 익스텐션 및 워크스페이스 설정

### 11. 실전 예시

- [실전 예시](./11-examples/실전-예시.md) - Post, Chat, Auth 기능 예시
- [주의사항](./11-examples/주의사항.md) - 자주하는 실수, Server Actions, layouts 폴더

### 12. 체크리스트 & 참고자료

- [코드 작성 체크리스트](./12-checklists/코드-작성-체크리스트.md) - PR 전 필수 체크리스트
- [추가 리소스](./12-checklists/추가-리소스.md) - 외부 학습 자료 링크

### 13. 공통 UI 컴포넌트 ⭐

- [공통 UI 컴포넌트 INDEX](./13-common-ui-component/00-INDEX.md) - 전체 가이드 목차 및 읽는 순서
- [기초 원칙](./13-common-ui-component/01-fundamentals.md) - 공통 컴포넌트 설계 기초
- [컴포넌트 패턴](./13-common-ui-component/02-component-patterns.md) - Compound, Slot, tailwind-variants(tv) 패턴
- [반응형 & 접근성](./13-common-ui-component/03-responsive-a11y.md) - webResponsive 토큰, a11y
- [애니메이션·테마·성능](./13-common-ui-component/04-animation-theme-perf.md) - 모션, 다크모드, 성능 최적화
- [실전 컴포넌트](./13-common-ui-component/05-real-components.md) - Button/Toast/Tooltip 완성형 예제
- [구조 요약](./13-common-ui-component/06-structure-summary.md) - 파일 구조·네이밍 총정리

### 14. 테스트 ⭐

- [테스트 가이드](./14-testing/테스트-가이드.md) - Vitest + Testing Library + MSW 작성 규칙, jsdom 한계

---

## 🔍 상황별 문서 찾기

| 하고 싶은 일              | 참고 문서                                                                                                                     |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **새 컴포넌트 만들기**    | [복사용 템플릿](./01-onboarding/복사용-템플릿.md) → [컴포넌트 구조](./06-code-style/컴포넌트-구조.md)                         |
| **새 API 훅 만들기**      | [복사용 템플릿](./01-onboarding/복사용-템플릿.md) → [TanStack Query 네이밍](./03-naming-conventions/TanStack-Query-네이밍.md) |
| **파일명 짓기**           | [네이밍 규칙 총정리](./03-naming-conventions/네이밍-규칙-총정리.md)                                                           |
| **TSDoc 작성하기**        | [TSDoc 작성 규칙](./05-documentation/TSDoc-작성-규칙.md)                                                                      |
| **Server/Client 결정**    | [Server vs Client Component](./07-nextjs-specific/Server-vs-Client-Component.md)                                              |
| **인증 리다이렉트 처리**  | [프록시 설정](./07-nextjs-specific/프록시.md)                                                                                 |
| **전역 상태 관리**        | [Zustand 스토어 규칙](./08-state-management/Zustand-스토어-규칙.md)                                                           |
| **라이브러리 선택**       | [라이브러리 가이드](./09-libraries/00-README.md)                                                                              |
| **공통 UI 컴포넌트 작성** | [공통 UI 컴포넌트 INDEX](./13-common-ui-component/00-INDEX.md)                                                                |
| **테스트 작성하기**       | [테스트 가이드](./14-testing/테스트-가이드.md)                                                                                |
| **API 목킹하기**          | [테스트 가이드 §5](./14-testing/테스트-가이드.md)                                                                             |
| **환경 변수 추가하기**    | [환경 변수 관리](./07-nextjs-specific/환경-변수.md)                                                                           |
| **PR 전 체크**            | [코드 작성 체크리스트](./12-checklists/코드-작성-체크리스트.md)                                                               |

---

## 📌 핵심 원칙

1. **Server Component 우선** - 기본은 서버, 필요할 때만 클라이언트. `cookies()`/`headers()`/`params`는 **await 필수**
2. **명확한 문서화** - 모든 export에 TSDoc, 호버로 즉시 이해 가능
3. **일관된 구조** - 폴더, 네이밍, 코드 구조의 일관성 유지
4. **타입 안정성** - 모든 코드에 명확한 타입 정의
5. **레이어 의존성** - app → layouts → features → entities → shared
6. **디자인 토큰 우선** - 시맨틱 토큰 유틸(`bg-primary-normal`, `text-label-normal` 등)만 사용, `dark:` variant 금지
7. **환경 변수는 스키마 경유** - 앱 코드는 `process.env`가 아니라 `shared/config/env.ts`의 `env.<KEY>`를 읽는다
8. **네트워크는 MSW로 검증** - 테스트에서 axios·API 함수를 모듈 스텁하지 않는다 (인터셉터가 통째로 우회된다)
9. **페칭 경로는 실행 위치로 갈린다** - 브라우저는 `axiosInstance`, Server Component·Route Handler는 `serverFetch`(`server-only`)
10. **메모이제이션은 컴파일러가 한다** - React Compiler가 켜져 있으므로(`reactCompiler: true`) `useMemo`/`useCallback`/`React.memo`를 습관적으로 넣지 않는다. 손으로 감싸는 것은 컴파일러가 커버하지 못하는 예외뿐이다

---

## 💡 문서 사용 팁

### IDE에서 빠르게 열기

각 문서는 150-600줄 이하로 작성되어 IDE에서 렉 없이 즉시 로딩됩니다.

### GitHub에서 보기

복잡한 구조를 한눈에 보고 싶다면 GitHub에서 보는 것을 추천합니다.

### 검색 활용

VS Code의 **Ctrl+P** 또는 **Cmd+P**로 파일명을 검색하여 빠르게 접근할 수 있습니다.

- `네이밍` 검색 → 네이밍 관련 문서들
- `Quick` 검색 → Quick Start
- `템플릿` 검색 → 복사용 템플릿

---

## 🔄 문서 업데이트 이력

- **2026년 8월 21일 (v6)**: React Compiler 도입 + docs 전수 ↔ 실물 대조 (45개 파일)
  - **React Compiler 활성화** — `reactCompiler: true` + `experimental.turbopackRustReactCompiler: true`(Babel 대신 Turbopack 내장 Rust 포트). 메모이제이션 지침이 "필요한 곳에 수동"에서 **"손으로 넣지 않는다"** 로 뒤집혔다
  - **서버 페칭 정본을 `serverFetch`로 통일** — 문서 9곳이 남겨 두던 `getCookieServer` + `fetch` 수동 조합을 교체
  - 실물 발췌 오류 교정: `getUserProfile`(엔드포인트 상수), `useDebounce`(화살표·기본값 300), `useInfiniteScroll`(실물 파라미터), `Providers`(MswProvider), `layout.tsx`(metadata 전문)
  - 문서가 금지 패턴을 정답으로 가르치던 예제 교정 — `process.env` 직접 접근, `redirect("/login?…")` 계약 리터럴
  - 토스트 호출을 `toast()`로 통일(`showToast`는 별칭으로 명시), Next 버전 표기를 마이너까지 박지 않도록 정리
  - `validate-docs` 검사 G 정규식 확장(라우트 변종) + **검사 H 신설**(서버 페칭 정본 우회 예제)

- **2026년 8월 21일 (v5)**: 테스트 인프라·런타임 안전망·표준 산출물 도입
  - Vitest + Testing Library + MSW 도입, [테스트 가이드](./14-testing/테스트-가이드.md) 신설
  - 환경 변수 Zod 스키마(`shared/config/env.ts`·`server-env.ts`) — `process.env` 직접 접근 금지
  - 서버 사이드 페칭 경로 `shared/lib/server-fetch.ts`(`server-only`) 신설
  - `sitemap.ts`·`robots.ts`·`opengraph-image.tsx`·`api/health` + `layout.tsx` 메타데이터 보강
  - `instrumentation.ts`(에러 모니터링 연결 지점), Dockerfile·dependabot·CODEOWNERS·commitlint
  - `validate-docs` 검사 F 추가 — README ↔ package.json(버전 표·스크립트 표) 대조
  - `templates/` → `optional/` 개명 반영

- **2026년 8월 5일 (v4)**: 문서·하네스 정합성 감사
  - `globals.css` 3-import + `layer(itandsy)` 격리 반영 (DS `fonts.css` 미사용 — 글꼴은 `next/font/local`이 정본)
  - ESLint/Prettier 문서를 실물 설정과 재대조 (printWidth 120 / trailingComma es5, eslint-config-prettier 미사용)
  - Next 16.2.12로 버전 표기 갱신
  - `/design`·`/logic`·`/connect-api`에 Definition of Done 신설
  - `.claude/workflows/` 3종과 루프 커맨드를 저장소로 회수
- **2026년 7월 16일 (v3)**: Next.js 16 스택 이식
  - Next.js 16.2 (Turbopack, async request API) + React 19.2 기준으로 전면 갱신 (React Compiler·typedRoutes는 미도입)
  - middleware.ts → src/proxy.ts 개명 반영 (미들웨어.md → 프록시.md)
  - Tailwind v4 CSS-first + @itandsy/design-system 토큰 체계로 전환 (@itandsy/react-common → @itandsy/design-system)
  - axios 기반 API 레이어(axiosInstance + 인터셉터), npm → pnpm, ESLint 9 flat config 반영
  - 공통 UI 컴포넌트 가이드 (13-common-ui-component/) 추가
- **2026년 2월 4일 (v2)**: Boilerplate 범용화
  - 프로젝트 특정 예시를 generic 패턴으로 변경
  - 선택적 라이브러리 분리 (09-libraries/optional/)
  - "참고용 예시" 섹션으로 실제 프로젝트 구현 사례 분리
- **2026년 2월 4일 (v1)**: 4,684줄 단일 파일을 34개 문서로 분할
  - IDE 성능 문제 해결 (Loading... 및 렉 제거)
  - 주제별 명확한 구분으로 검색 및 탐색 용이
  - 신입 개발자 온보딩 가이드 추가
  - 복사용 템플릿 추가

---

**메인 README**: [../README.md](../README.md)

**최종 업데이트**: 2026년 8월 21일
