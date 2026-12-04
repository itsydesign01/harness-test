변경사항 코드리뷰:

---

## 리뷰 대상

1. `git diff dev` (또는 `HEAD~N`)로 변경된 파일 확인
2. 변경된 모든 파일을 읽어서 분석

---

## 리뷰 실행

3. **code-reviewer 서브에이전트**를 호출하여 자동 리뷰 실행

---

## 리뷰 기준

### 🔴 Critical (즉시 수정 필요)

- 레이어 의존성 위반 (`app → layouts → features → entities → shared`)
- 다른 슬라이스의 **내부 파일** 직접 import — 배럴(`@/features/<슬라이스>`) 경유는 단방향·타입 위주로 허용 ([레이어-의존성.md](../../docs/02-architecture/레이어-의존성.md) "문제 2" 기준)
- `any` 타입 사용
- 보안 취약점 (XSS, injection 등)

### 🟡 Warning (수정 권장)

- 네이밍 규칙 위반 (파일명, API 함수, Query/Mutation 훅, 핸들러)
- Props 타입 미분리 — 형제 `Component.type.ts` **또는** `@/shared/types` 집중 배치 둘 다 허용 (둘 다 아니면 지적)
- `import type` 미사용
- Server/Client Component 분리 부적절
- Figma 디스크립션 동작 미반영
- `cn()` 미사용으로 Tailwind 클래스 충돌 가능성
- `dark:` 클래스 포함 (다크모드 미사용)
- DS `negative` 입력(`TextField`/`TextBox`/`ComboBox`)과 `FieldErrorText` 병기 — 오류 문구가 두 번 표시됨 (CLAUDE.md "필드 인라인 오류" 판정표)

### 🔵 Info (참고)

- Import 순서 불일치 (React/Next → 외부 라이브러리 → `@/shared` → `@/entities` → `@/features` → `@/layouts` → `@/app` → `@/assets` → 상대경로)
- TSDoc 누락
- 불필요한 `console.log` 잔존

---

## 결과 형식

```
🔴 [파일:라인] — [위반 설명]
🟡 [파일:라인] — [위반 설명]
🔵 [파일:라인] — [위반 설명]

총평: Critical N건 / Warning N건 / Info N건
```

🔴 Critical이 있으면 즉시 수정할지 사용자에게 확인.

---

## 추가 최적화 (선택)

리뷰 후 코드 품질을 더 높이고 싶다면:

> `/simplify` — 코드 재사용성·중복·효율성을 3개 병렬 에이전트로 자동 검토 & 수정
