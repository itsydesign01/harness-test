1단계: UI 구현 (디자인만, 기능 로직 없음)

제공된 Figma 디자인 URL을 기준으로 UI를 구현해줘.

---

## 시작: TODO 등록

커맨드 실행 즉시, 아래 Phase들을 **TodoWrite로 전부 등록**해:

```
Phase A: 디자인 분석 — pending
Phase B: 컴포넌트 매핑 — pending
Phase C: UI 구현 — pending
Phase D: 코드 품질 — pending
Phase E: 검증 루프 — pending
Phase F: 자동 리뷰 — pending
```

**각 Phase 시작 시 → in_progress로 변경, 완료 시 → completed로 변경. 반드시 순서대로.**

---

## Phase A: 디자인 분석

> **시작 조건**: 없음 (첫 Phase)
> **완료 조건**: 뷰포트별 스타일 값 추출표 작성 + 토큰/수동 구분 완료

1. 제공된 **모든 URL**을 Figma MCP `get_design_context`로 각각 읽어 (준 URL 전부 필수, 하나도 스킵 금지)
2. 텍스트가 `���`로 깨져 있으면 해당 노드를 개별 재요청하거나 스크린샷으로 육안 확인. **절대 추측 텍스트 금지**
3. 각 뷰포트별 스타일 값 추출표 작성:

| 속성      | xs(<600) | sm(600~991) | md(992~1199) | lg(≥1200) |
| --------- | -------- | ----------- | ------------ | --------- |
| font-size | ?        | ?           | ?            | ?         |
| padding   | ?        | ?           | ?            | ?         |
| gap       | ?        | ?           | ?            | ?         |
| height    | ?        | ?           | ?            | ?         |

4. 뷰포트 간 **달라지는 값**과 **동일한 값** 구분
5. `webResponsive-*` spacing 토큰이 자동 처리하는 것(CSS 변수가 뷰포트별로 바뀌므로 `sm:`/`md:`/`lg:` 접두사 금지) ↔ 브레이크포인트를 직접 명시해야 하는 것 분리

### ✅ Phase A 체크포인트

아래를 사용자에게 출력하고, 다음 Phase로 넘어가:

```
✅ Phase A 완료
- 읽은 URL: N/N개 · 추출표 작성 완료
- 토큰 자동 처리: [목록] / 수동 명시: [목록]
- 추측한 값: 없음 (있으면 ❌ 표시하고 사용자에게 질문)
```

---

## Phase B: 컴포넌트 매핑

> **시작 조건**: Phase A 체크포인트 통과
> **완료 조건**: 모든 Figma 컴포넌트가 design-system 매핑 또는 신규 생성으로 분류됨

6. CLAUDE.md의 Code Connect 매핑 테이블 확인 → Figma 컴포넌트를 `@itandsy/design-system` 컴포넌트로 변환
7. **모든 값을 Figma 코드에서 정확히 추출** — props(variant/size/color), 텍스트, 크기, 색상, 간격, 아이콘, 레이아웃 구조 등 **어떤 값도 추측 금지**. 확인 불가 시 사용자에게 질문
8. 라이브러리에 있는 컴포넌트는 **절대 새로 만들지 마**. 반드시 import
9. 라이브러리에 없는 컴포넌트만 새로 생성 — **슬라이스 루트에 `PascalCase.tsx`**로 둔다(`features/[domain]/Xxx.tsx`). 슬라이스는 flat이므로 `components/` 같은 세그먼트 폴더를 만들지 않는다
10. Props가 부족하면 새로 만들지 말고 **사용자에게 알려줘**

### ✅ Phase B 체크포인트

```
✅ Phase B 완료
- design-system 컴포넌트: [사용할 목록]
- 신규 생성 컴포넌트: [목록] (없으면 "없음")
- 확인 불가하여 질문할 사항: [목록] (없으면 "없음")
```

---

## Phase C: UI 구현

> **시작 조건**: Phase B 체크포인트 통과 + 질문 사항 해결됨
> **완료 조건**: 모든 뷰포트의 UI가 하나의 컴포넌트에 반응형으로 구현됨

11. 모든 뷰포트의 디자인을 **Tailwind 반응형 클래스로 하나의 컴포넌트에 구현**
    - 브레이크포인트는 **min-width mobile-first**(`sm:600` / `md:992` / `lg:1200`): 기본값(xs)을 먼저 쓰고 **값이 달라지는 지점에만** `sm:`/`md:`/`lg:`를 얹는다. 값이 같은 구간에 접두사를 중복 부착하지 않는다
    - `webResponsive-*` spacing 토큰에는 브레이크포인트 접두사를 붙이지 않는다 (CSS 변수가 자동 전환)
    - 표준 bp로 표현할 수 없는 지점만 커스텀 브레이크포인트 사용
12. 순수 UI만: 레이아웃, 컴포넌트 배치, 스타일링, 반응형
13. 이벤트 핸들러는 빈 함수 (`console.log`만)
14. 상태 관리는 기본 `useState`만 (폼 입력값 정도)
15. API 호출 없음
16. **추측 구현 금지** — Figma에서 확인할 수 없는 값(텍스트, 크기, 색상, 아이콘 등)은 추측하지 말고 **사용자에게 질문**. 모르면 물어볼 것
    - Empty 상태는 `EmptyState`(shared/ui). 검증 인라인 오류 자리는 **DS 입력이면 별도 요소를 두지 않는다** — `TextField`·`TextBox`·`ComboBox`는 `negative` prop이 오류 문구 자리를 이미 갖고 있다(문구 연결은 이후 /logic에서). `SelectBox`·컨트롤·커스텀 필드처럼 DS가 오류 표시를 제공하지 않는 경우에만 `FieldErrorText`(shared/ui) 자리를 만든다 — CLAUDE.md "필드 인라인 오류" 판정표를 따른다
17. Figma 이미지 에셋은 `curl`로 다운로드 → `src/assets/images/[domain]/`에 저장. 1MB 초과 시 리사이즈
18. SVG 아이콘은 Figma MCP에서 PNG/JPG로 export하여 `curl`로 다운로드 → `src/assets/images/[domain]/icons/`에 임시 저장 → `// TODO: SVG로 교체 필요` 주석 추가. 나중에 사용자가 SVG 파일을 제공하면 `@svgr/webpack`으로 import 전환
19. `dark:` Tailwind 클래스 제거 (다크모드 미사용)

### ✅ Phase C 체크포인트

```
✅ Phase C 완료
- 생성/수정한 파일: [목록]
- 반응형: 기본값(xs) + 값이 달라지는 bp만 명시 · `webResponsive-*`에 bp 접두사 없음: ✓
- 이미지 다운로드: N개 완료
- SVG 임시 다운로드 + TODO: N개
- 추측한 값: 없음 (있으면 ❌)
- dark: 클래스: 없음 (있으면 ❌)
```

---

## Phase D: 코드 품질

> **시작 조건**: Phase C 체크포인트 통과
> **완료 조건**: tsc 에러 0개

20. Props 타입은 컴포넌트 파일 밖으로 분리 — 형제 `Component.type.ts` **또는** `@/shared/types` 집중 배치 중 하나(둘 다 허용), `import type` 사용
21. TSDoc 주석
22. Import 순서(`simple-import-sort` 그룹 순): React/Next → 외부 라이브러리(`@itandsy/design-system` 포함) → `@/shared` → `@/entities` → `@/features` → `@/layouts` → `@/app` → `@/assets` → 상대경로
23. `cn()` 유틸리티로 Tailwind 관리
24. `pnpm type-check` 실행하여 타입 에러 확인 (앱 + `optional` 프로그램 둘 다 검사)

### ✅ Phase D 체크포인트

```
✅ Phase D 완료
- Props 타입 분리: ✓
- tsc 에러: 0개
```

---

## Phase E: 검증 루프 (필수 — 사용자 승인 전까지 반복)

> **시작 조건**: Phase D 체크포인트 통과
> **완료 조건**: 8개 뷰포트 전부 통과 + 사용자 승인

25. 각 뷰포트(1920, 1200, 1199, 992, 991, 600, 599, 360)에서:
    - Figma `get_screenshot` 촬영
    - Playwright로 동일 뷰포트 스크린샷 촬영
    - 두 스크린샷 **나란히 비교** → 차이점 목록 작성
26. 차이 있으면 → Figma 코드에서 **정확한 값 grep** → 수정 → **25번부터 재검증**
27. 전 뷰포트 통과 후 사용자에게 결과 보고
28. **사용자 승인**될 때까지 추가 수정 반복
29. 검증 완료 후 촬영한 **스크린샷 파일은 모두 삭제** (프로젝트에 불필요한 이미지 잔류 방지)
30. `.playwright-mcp/` 폴더가 존재하면 **내부 파일 전부 삭제 후 폴더도 제거** (Playwright MCP가 생성하는 로그/스냅샷/스크린샷 임시 파일)

### ✅ Phase E 체크포인트

```
✅ Phase E 완료
- ✅ 1920px — Pass
- ✅ 1200px — Pass
- ✅ 1199px — Pass
- ✅  992px — Pass
- ✅  991px — Pass
- ✅  600px — Pass
- ✅  599px — Pass
- ✅  360px — Pass
- 스크린샷 파일 정리: ✓
- .playwright-mcp/ 정리: ✓
- 사용자 승인: 대기 중
```

---

## Phase F: 자동 리뷰 & 최적화

> **시작 조건**: Phase E에서 사용자 승인 완료
> **완료 조건**: code-reviewer 🔴 Critical 0개 + /simplify 완료

31. code-reviewer 서브에이전트를 호출하여 아키텍처·네이밍·타입 규칙 위반 여부 자동 리뷰
32. 리뷰 결과에서 🔴 Critical이 있으면 즉시 수정
33. `/simplify` 실행하여 코드 재사용성·중복·효율성 자동 검토 & 수정
    - 특히 Tailwind 클래스 중복, 불필요한 래퍼 컴포넌트, 라이브러리 컴포넌트 미활용 등 확인

### ✅ Phase F 체크포인트

```
✅ Phase F 완료
- code-reviewer: Critical 0 / Warning N / Info N
- /simplify: 완료
```

---

## 완료 후 안내

**모든 TODO가 completed인지 확인한 후** 사용자에게 다음 단계 안내:

> "UI 구현이 완료되었습니다. 다음 단계를 선택해주세요:
>
> - 기능 로직 구현: `/logic [Figma 디스크립션 URL]`
> - 추가 검증만: `/verify [페이지 경로]`"

**이 단계에서는 절대 기능 로직이나 API를 구현하지 마. UI만.**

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

### design 단계 고유

11. Figma에서 읽은 **화면 구성 요소가 전부 반영** — 누락 0건 (읽은 노드 대비 대조)
12. 4대 상태(Default·Loading·Empty·Error) 중 **디자인에 존재하는 상태 처리** 존재 · Empty는 `EmptyState`(`@/shared/ui`) 사용
13. 화면 문구가 **Figma 텍스트와 문자 단위 일치** — 추측·의역·placeholder 텍스트 0건
14. 반응형이 mobile-first — 기본값(xs)이 먼저 오고 **값이 달라지는 bp에만** `sm:`/`md:`/`lg:`가 붙음 (값이 같은 구간의 접두사 중복 0건)
15. `webResponsive-*` 토큰에 bp 접두사 0건 — `sm:`/`md:`/`lg:`/`xs:` + `webResponsive-` grep 결과 0
16. 이벤트 핸들러가 빈 함수 수준 — 변경 파일에 비즈니스 로직·API 호출(`axiosInstance`/`fetch`/`useQuery`/`useMutation`) 0건
17. 임의 hex·px 하드코딩 0건 — 색·타이포·라운드·간격이 DS 시맨틱 토큰 유틸(`bg-primary-normal`·`text-body1-normal-bold`·`rounded-largeButton`·`webResponsive-*` 등)로 표현됨
18. 이번 단계에서 다운로드한 이미지 파일이 전부 **1MB 이하** (`ls -l`/`find -size`로 확인)

### 런타임 (스모크 결과로만 판정)

> checker는 브라우저를 직접 띄울 수 없다. 아래 항목은 프롬프트로 전달된 **스모크(smoke) 결과**로만 판정한다. **스모크 결과가 없거나 `ran:false`면 확인 불가 → FAIL**이다. 스모크 없이 PASS를 주지 않는다.

19. 대상 페이지 렌더 성공 — `render:true` (에러 화면·빈 화면 아님)
20. 콘솔 error 0건 — `consoleErrors` 빈 배열 (warning은 무시)
21. 네트워크 4xx/5xx 실패 0건 — `networkFailures` 빈 배열

### 테스트

22. 테스트 회귀 0건 — `pnpm test` 종료 코드 0. 기존 테스트가 깨지지 않았는지만 판정한다. (테스트 **신규 작성**은 이 단계의 DoD가 아니다 — 필요하면 test-writer 에이전트로 별도 진행)

$ARGUMENTS
