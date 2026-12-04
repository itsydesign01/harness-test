코드를 수정하지 말고 분석만 해줘.

---

## 분석 항목

### 1. 영향 범위

- 영향받는 파일 목록 (경로 + 역할)
- 새로 생성해야 할 파일 목록
- 수정이 필요한 기존 파일 목록

### 2. 아키텍처 검증

- 레이어 의존성 위반 여부 (`app → layouts → features → entities → shared`)
- features 간 직접 import 여부
- Server/Client Component 분리 적절성
- FSD 구조 준수 여부 (features/entities 슬라이스는 flat — 배럴 `index.ts` 경유 import)

### 3. 재사용 가능한 기존 코드

- `@itandsy/design-system`에서 사용 가능한 컴포넌트 목록
- `shared/`에 이미 있는 hooks/utils/types
- 기존 features에서 참고할 수 있는 유사 구현

### 4. 리스크 & 사이드이펙트

- 기존 기능에 영향을 줄 수 있는 변경
- 공유 상태/타입 변경 시 파급 범위
- 성능 관련 우려 사항

### 5. 구현 계획

- 추천 구현 순서 (의존성 기반)
- 예상 파일 구조
- 주의할 점

---

## 출력 형식

각 항목을 표 또는 목록으로 정리. 코드 수정은 절대 하지 마.

작업: $ARGUMENTS
