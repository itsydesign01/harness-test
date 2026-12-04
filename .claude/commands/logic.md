2단계: 기능/동작 로직 구현 (API 연결 없음)

Figma 디스크립션의 동작 명세를 읽고 기능을 구현해줘.

---

## 시작: TODO 등록

커맨드 실행 즉시, 아래 Phase들을 **TodoWrite로 전부 등록**해:

```
Phase A: 디스크립션 분석 — pending
Phase B: 타입 정의 — pending
Phase C: 기능 구현 — pending
Phase D: 코드 품질 — pending
Phase E: 동작 검증 — pending
```

**각 Phase 시작 시 → in_progress로 변경, 완료 시 → completed로 변경. 반드시 순서대로.**

---

## Phase A: 디스크립션 분석

> **시작 조건**: 없음 (첫 Phase)
> **완료 조건**: 동작 체크리스트가 사용자에게 보여지고 확인됨

1. Figma MCP로 디스크립션을 읽어 `[동작]`·`[필수 입력]`·`[수정 시 다른 점]` 전 항목 목록화
2. 구현할 동작 체크리스트 작성 후 사용자에게 보여줘 (누락 방지)

### ✅ Phase A 체크포인트

```
✅ Phase A 완료
- [동작]: N개 · [필수 입력]: N개 · [수정 시 다른 점]: N개
- 불명확·질문 필요: [목록] (있으면 사용자에게 질문)
```

---

## Phase B: 타입 정의

> **시작 조건**: Phase A 체크포인트 통과 + 질문 사항 해결됨
> **완료 조건**: 타입 정의 + Hook 구조 생성 완료

3. 타입 정의 — Figma 필드명 기반으로 슬라이스 루트의 `[domain].type.ts`에 미리 정의
4. Query/Mutation 훅 구조 생성 — 슬라이스는 flat이다 (`hooks/` 세그먼트 폴더 만들지 말 것)
   - 조회: `entities/[domain]/[domain].query.ts` / 변경: `features/[domain]/[domain].mutation.ts` (파일 상단 `"use client"`)
   - `queryFn`/`mutationFn`은 **빈 함수 + TODO 주석**

### ✅ Phase B 체크포인트

```
✅ Phase B 완료
- 정의한 타입: [목록]
- 생성한 Hook: [목록]
```

---

## Phase C: 기능 구현

> **시작 조건**: Phase B 체크포인트 통과
> **완료 조건**: 디스크립션의 모든 동작 항목이 구현됨

5. Context7 MCP로 **React Hook Form + Zod 최신 패턴** 조회하여 참고
6. 기획자가 작성한 모든 동작 명세(`[동작]`·`[필수 입력]`·`[수정 시 다른 점]`)를 구현:
   - 필수 입력 validation (React Hook Form + Zod) — 문구는 디스크립션·Figma 텍스트에서 확인된 값(지어내지 않는다). 인라인 오류 전달 경로는 입력 컴포넌트에 따라 갈린다: DS `TextField`·`TextBox`·`ComboBox`는 `negative={errors.x?.message}`로 넘기고 **`FieldErrorText`를 병기하지 않는다**(문구 중복 렌더). DS `SelectBox`·컨트롤(`CheckBox`/`Radio`/`Switch`)·커스텀 필드처럼 오류 prop이 없을 때만 `FieldErrorText`(shared/ui)로 렌더하고 `aria-describedby`를 연결한다. 판정표는 CLAUDE.md "필드 인라인 오류" 절
   - 조건부 표시/숨김·활성화/비활성화·값 고정
   - 추가/삭제 동작 (최대 개수 제한 등)
   - 페이지 이동 (`router.push`)
   - 수정 모드에서 다른 동작 (`[수정 시 다른 점]` 전 항목)
7. API가 필요한 곳은 **빈 함수 + TODO 주석**으로 남겨 (TODO에 대상 오퍼레이션 병기 — 예: `// TODO: POST /auth/login (connect-api)`)
8. **API 연결하지 마. 3단계에서 함**
9. **추측 구현 금지** — 디스크립션에 없는 동작은 구현하지 말 것. 불명확한 사항은 **사용자에게 질문**

### ✅ Phase C 체크포인트

```
✅ Phase C 완료
- 구현 완료 동작: [Phase A 체크리스트 대비 ✓/✗]
- TODO(API 연결 대기): N개
- 추측 구현: 없음 (있으면 ❌)
```

---

## Phase D: 코드 품질 & 최적화

> **시작 조건**: Phase C 체크포인트 통과
> **완료 조건**: tsc 에러 0개 + code-reviewer 🔴 Critical 0개

10. `pnpm type-check` 실행하여 타입 에러 확인 (앱 + `optional` 프로그램 둘 다 검사)
11. code-reviewer 서브에이전트로 아키텍처·네이밍·타입 자동 리뷰
12. 🔴 Critical 있으면 즉시 수정
13. `/simplify` 실행하여 로직 중복, 불필요한 상태 관리, 비효율적 렌더링 패턴 자동 검토 & 수정

### ✅ Phase D 체크포인트

```
✅ Phase D 완료
- tsc 에러: 0개
- code-reviewer: Critical 0 / Warning N / Info N
- /simplify: 완료
```

---

## Phase E: 동작 검증

> **시작 조건**: Phase D 체크포인트 통과
> **완료 조건**: 모든 동작 시나리오가 Playwright로 검증됨

14. Playwright로 구현된 기능 검증:
    - 조건부 표시/숨김이 동작하는지
    - 필수 입력 validation이 동작하는지
    - 상태 전이가 정상인지
15. 문제 있으면 수정 → 재검증 반복

### ✅ Phase E 체크포인트

```
✅ Phase E 완료
- 검증한 동작 시나리오: N/N개 통과
```

---

## 완료 체크리스트 (모든 TODO가 completed인지 확인)

- [ ] Phase A 체크리스트 전 항목 반영 (`[동작]`·`[필수 입력]`·`[수정 시 다른 점]` 전건)
- [ ] validation 전건 구현 — 오류 전달은 DS 입력이면 `negative`, 오류 prop 없는 입력·커스텀 필드만 `FieldErrorText`(둘을 함께 쓰지 않았는지 확인)
- [ ] API 호출 부분은 전부 TODO로 남김 (대상 오퍼레이션 병기)
- [ ] 타입 에러 없음
- [ ] code-reviewer 리뷰 통과

---

## 완료 후 안내

사용자에게 다음 단계 안내:

> "기능 로직 구현이 완료되었습니다. API를 연결하려면 `/connect-api [도메인 또는 API 정보]`를 실행해주세요."

---

## Definition of Done (checker 판정 항목)

> checker(`.claude/agents/checker.md`)는 **이 목록만** 근거로 항목별 PASS/FAIL을 판정한다. 판정 대상 파일은 maker 신고를 믿지 말고 `git status --porcelain`(추적+미추적, `node_modules` 제외)으로 직접 산출한다. 각 항목은 **명령 실행·파일 읽기·grep**만으로 확인 가능해야 하며, 확인 불가하면 FAIL(사유: 확인 불가)이다.

### 공통 (design·logic·connect-api 3단계 동일)

1. `pnpm type-check` 종료 코드 0 — 타입 에러 0건 (`tsc --noEmit` + `optional` 프로그램 둘 다 통과해야 한다)
2. 변경 파일 대상 `pnpm exec eslint <변경 파일…>` 에러 0건 (warning은 FAIL 아님)
3. 변경 파일에 `dark:` 유틸 클래스 0건 — grep 결과 0 (`.claude/hooks/quality-check.js`가 BLOCK하는 항목)
4. DS(`@itandsy/design-system`)에 이미 있는 컴포넌트를 새로 구현한 파일 0건 — 신규 컴포넌트는 DS 미제공임이 확인돼야 한다
5. 같은 필드 그룹에서 DS `negative` 입력(`TextField`/`TextBox`/`ComboBox`)과 `FieldErrorText` 병기 0건
6. 레이어 의존성 위반 0건 — `app → layouts → features → entities → shared` 단방향, `../` 상대경로 import 0건
7. 파일명·네이밍 규칙 준수 — 컴포넌트 PascalCase + 화살표 함수 `export default`, 훅·유틸·상수·타입·스토어 kebab-case + named export
8. import 순서 준수 — React/Next → 외부 → `@/shared` → `@/entities` → `@/features` → `@/layouts` → `@/app` → `@/assets` → 상대경로 (`simple-import-sort/imports` 에러 0)
9. 추측값 0건 — 단계 입력 자료(Figma·제공된 명세)에서 확인되지 않은 값·동작·문구·필드를 만들어 넣지 않았고, 불명확한 항목은 구현하지 않고 openQuestions로 보고돼 있다
10. 변경 파일의 export된 컴포넌트·훅·유틸·타입에 TSDoc 주석 존재

### logic 단계 고유

11. 디스크립션의 `[동작]`·`[필수 입력]`·`[수정 시 다른 점]` **전 항목이 구현** — 누락 0건 (진행 거부·인라인 오류·화면 이동 전부)
12. validation이 **React Hook Form + Zod**로 구현되고, 오류 문구가 디스크립션·Figma 텍스트에서 확인된 값과 일치 — 임의 문구 0건
13. 인라인 오류 전달 경로가 컴포넌트 유형과 일치 — DS `TextField`/`TextBox`/`ComboBox`는 `negative={errors.x?.message}` · `SelectBox`·컨트롤(`CheckBox`/`Radio`/`Switch`)·커스텀 필드는 `FieldErrorText` + `aria-describedby` 연결
14. API 호출부가 **전부 TODO로 남아 있음** — 변경 파일에 실제 호출(`axiosInstance`·`fetch`) 0건, `queryFn`/`mutationFn`은 빈 함수
15. 각 API TODO에 **대상 오퍼레이션이 병기**됨 (예: `// TODO: POST /auth/login (connect-api)`) — 오퍼레이션 없는 맨 TODO 0건
16. 쿼리/뮤테이션 훅 파일(`*.query.ts`/`*.mutation.ts`) 첫 줄에 `"use client"` 선언
17. 슬라이스가 flat — 훅·타입·API 파일이 슬라이스 루트에 있고 `hooks/` 같은 세그먼트 폴더를 만들지 않았음 · 조회는 `entities/[domain]/`, 변경은 `features/[domain]/`

### 런타임 (스모크 결과로만 판정)

> checker는 브라우저를 직접 띄울 수 없다. 아래 항목은 프롬프트로 전달된 **스모크(smoke) 결과**로만 판정한다. **스모크 결과가 없거나 `ran:false`면 확인 불가 → FAIL**이다. 스모크 없이 PASS를 주지 않는다.

18. 대상 페이지 렌더 성공 — `render:true` (에러 화면·빈 화면 아님)
19. 콘솔 error 0건 — `consoleErrors` 빈 배열 (warning은 무시)
20. 네트워크 4xx/5xx 실패 0건 — `networkFailures` 빈 배열

### 테스트

21. 테스트 회귀 0건 — `pnpm test` 종료 코드 0. 기존 테스트가 깨지지 않았는지만 판정한다. (테스트 **신규 작성**은 이 단계의 DoD가 아니다 — 필요하면 test-writer 에이전트로 별도 진행)

입력(Figma 디스크립션 URL): $ARGUMENTS
