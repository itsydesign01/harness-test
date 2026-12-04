3단계: API 연결

제공된 API 정보(스웨거 URL·엔드포인트 명세 등 — `$ARGUMENTS`)를 기반으로 기존 TODO 부분을 실제 API 호출로 연결해줘.

- **응답 envelope**: 명세가 envelope를 정의하면(예: `{ success, data, meta }` / `{ success: false, error: { code, message, details } }`) axios 인터셉터·공통 타입에서 한 번에 처리하고, 개별 호출부는 `data`만 다룬다.
- **풀스택 프로젝트**(같은 저장소의 Next Route Handlers가 백엔드인 경우): mock 서버 대신 **자기 Route Handler 구현과 직접 연결**한다. 이때 Route Handler도 제공된 API 명세를 준수해야 하며, 명세와 다르게 구현이 필요하면 임의 변경하지 말고 사용자에게 보고한다.

---

## 시작: TODO 등록

커맨드 실행 즉시, 아래 Phase들을 **TodoWrite로 전부 등록**해:

```
Phase A: 현황 파악 — pending
Phase B: API 구현 — pending
Phase C: 에러 핸들링 — pending
Phase D: 코드 품질 — pending
Phase E: E2E 검증 — pending
```

**각 Phase 시작 시 → in_progress로 변경, 완료 시 → completed로 변경. 반드시 순서대로.**

---

## Phase A: 현황 파악

> **시작 조건**: 없음 (첫 Phase)
> **완료 조건**: 모든 TODO 지점이 API 정보와 매칭됨

1. 현재 코드에서 `// TODO` 주석이 달린 API 호출 지점을 **전부 검색**하여 목록화
2. 제공된 API 정보와 TODO 지점을 오퍼레이션 단위로 매칭. 명세에 있는데 TODO가 없는 오퍼레이션·TODO가 있는데 명세에 없는 지점을 각각 표로 보고

### ✅ Phase A 체크포인트

```
✅ Phase A 완료
- TODO 지점: N개 · 매칭 완료: N/N개
- 명세에만 있는 오퍼레이션: [목록 — 이번 범위인지 확인] / TODO에만 있는 지점: [목록]
- 매칭 불가 (정보 부족): [목록] (있으면 사용자에게 질문)
```

---

## Phase B: API 구현

> **시작 조건**: Phase A 체크포인트 통과 + 질문 사항 해결됨
> **완료 조건**: 모든 TODO가 실제 API 호출로 교체됨

3. Context7 MCP로 **TanStack Query v5 + Axios 최신 패턴** 조회하여 참고
4. 슬라이스 루트의 `[domain].api.ts`(조회는 `entities/`, 변경은 `features/`)에 실제 API 호출 구현 (axiosInstance 사용 — 경로·메서드·파라미터는 제공된 명세 그대로)
5. 같은 슬라이스 루트의 `[domain].type.ts`에 요청/응답 타입 정의 — 필드명·타입·enum 값을 제공된 명세와 1:1로 맞춘다(임의 변경 금지). 기존 추론 타입과 병합
6. `shared/constants/query-keys.constant.ts`에 Query Key 추가 (없으면)
7. Query/Mutation 훅의 `queryFn`/`mutationFn` 연결

### ✅ Phase B 체크포인트

```
✅ Phase B 완료
- 구현한 API 함수: [목록]
- 연결한 Hook: [목록]
- 남은 TODO: 0개
```

---

## Phase C: 에러 핸들링 & UI 반영

> **시작 조건**: Phase B 체크포인트 통과
> **완료 조건**: 에러/로딩 상태가 UI에 반영됨

8. 에러 핸들링 — 제공된 명세의 에러 코드로 분기:
   - 검증(422 등 필드 오류): 응답의 필드 오류를 RHF `setError`로 폼 상태에 주입해 **/logic이 배선해 둔 인라인 오류 경로를 그대로 태운다** — DS 입력은 `negative`, 오류 prop이 없는 입력·커스텀 필드는 `FieldErrorText`. 여기서 오류 표시 요소를 새로 추가하지 않는다(문구 중복). 입력값은 유지
   - 비즈니스 거절(409·403·410 등): 디자인에 정의된 문구로 안내(다이얼로그·토스트)
   - 네트워크·타임아웃·서버(500): 공통 오류 토스트 + 재시도, 입력값 유지
   - 세션 만료(401): 재로그인 유도·작성 중 데이터 임시 보존(공통 처리 — 인터셉터)
9. 로딩/에러/Empty 상태 UI 반영 (Empty는 `EmptyState`(shared/ui))
10. 서버 데이터 ↔ 폼 데이터 변환 로직 (필요 시)

### ✅ Phase C 체크포인트

```
✅ Phase C 완료
- 에러 핸들링: ✓
- 로딩 상태 UI: ✓
- 데이터 변환 로직: ✓ (또는 "불필요")
```

---

## Phase D: 코드 품질 & 최적화

> **시작 조건**: Phase C 체크포인트 통과
> **완료 조건**: tsc 에러 0개

11. `pnpm type-check` 실행하여 타입 에러 확인 (앱 + `optional` 프로그램 둘 다 검사)

### ✅ Phase D 체크포인트

```
✅ Phase D 완료
- tsc 에러: 0개
```

---

## Phase E: 전체 플로우 검증

> **시작 조건**: Phase D 체크포인트 통과
> **완료 조건**: 전체 플로우가 Playwright로 검증됨

15. Playwright로 전체 플로우 검증:
    - API 호출이 정상 동작하는지 (네트워크 탭 확인)
    - 데이터 로딩 → 표시가 정상인지
    - 폼 제출 → 응답 처리가 정상인지
    - 에러 케이스 처리가 정상인지
16. 문제 있으면 수정 → 재검증 반복

### ✅ Phase E 체크포인트

```
✅ Phase E 완료
- API 호출 정상: ✓
- 데이터 로딩/표시: ✓
- 폼 제출/응답: ✓
- 에러 케이스: ✓
```

---

## 완료 체크리스트 (모든 TODO가 completed인지 확인)

- [ ] 모든 TODO 주석이 실제 API 호출로 교체됨
- [ ] 요청/응답 타입이 제공된 API 명세와 1:1 — 필드명·enum 값 임의 변경 0건
- [ ] Query Key 등록 완료
- [ ] 에러 핸들링 — 명세의 에러 코드 분기·확정 문구 사용
- [ ] 로딩/에러/Empty 상태 UI 반영
- [ ] 타입 에러 없음
- [ ] 전체 플로우 Playwright 검증 통과

---

## 완료 후 안내

> "API 연결이 완료되었습니다. 전체 검증을 하려면 `/verify-screen [route] [figma-url]`을 실행해주세요."

---

## Definition of Done

### 공통 (design·logic·connect-api 3단계 동일)

1. `pnpm type-check` 종료 코드 0 — 타입 에러 0건 (`tsc --noEmit` + `optional` 프로그램 둘 다 통과해야 한다)
2. 변경 파일 대상 `pnpm exec eslint <변경 파일…>` 에러 0건 (warning은 FAIL 아님)
3. 변경 파일에 `dark:` 유틸 클래스 0건 — grep 결과 0
4. DS(`@itandsy/design-system`)에 이미 있는 컴포넌트를 새로 구현한 파일 0건 — 신규 컴포넌트는 DS 미제공임이 확인돼야 한다
5. 같은 필드 그룹에서 DS `negative` 입력(`TextField`/`TextBox`/`ComboBox`)과 `FieldErrorText` 병기 0건
6. 레이어 의존성 위반 0건 — `app → layouts → features → entities → shared` 단방향, `../` 상대경로 import 0건
7. 파일명·네이밍 규칙 준수 — 컴포넌트 PascalCase + 화살표 함수 `export default`, 훅·유틸·상수·타입·스토어 kebab-case + named export
8. import 순서 준수 — React/Next → 외부 → `@/shared` → `@/entities` → `@/features` → `@/layouts` → `@/app` → `@/assets` → 상대경로 (`simple-import-sort/imports` 에러 0)
9. 추측값 0건 — 단계 입력 자료(Figma·제공된 명세)에서 확인되지 않은 값·동작·문구·필드를 만들어 넣지 않았고, 불명확한 항목은 구현하지 않고 질문으로 보고돼 있다
10. 변경 파일의 export된 컴포넌트·훅·유틸·타입에 TSDoc 주석 존재

## 입력

입력(도메인·오퍼레이션 범위 또는 API 정보 — 스웨거 URL·엔드포인트 명세 등): $ARGUMENTS
