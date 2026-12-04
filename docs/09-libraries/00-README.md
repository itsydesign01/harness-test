# 라이브러리 가이드

📍 **위치**: [홈](../00-README.md) > [라이브러리](../09-libraries/) > 00-README

---

## 📦 필수 라이브러리

이 boilerplate에 기본 포함된 라이브러리입니다. 모든 프로젝트에서 사용합니다.

| 라이브러리                              | 용도                                | 문서                                               |
| --------------------------------------- | ----------------------------------- | -------------------------------------------------- |
| **TanStack Query** (^5)                 | 서버 상태 관리                      | [주요 라이브러리](./주요-라이브러리.md)            |
| **Zustand** (^5)                        | 클라이언트 상태 관리                | [주요 라이브러리](./주요-라이브러리.md)            |
| **@itandsy/design-system**              | 사내 디자인 시스템 (UI·토큰·토스트) | [상세 가이드](./optional/itandsy-design-system.md) |
| **axios** (^1)                          | HTTP 클라이언트 (`axiosInstance`)   | [주요 라이브러리](./주요-라이브러리.md)            |
| **React Hook Form** (^7) + **Zod** (^4) | 폼 관리·스키마 검증                 | [주요 라이브러리](./주요-라이브러리.md)            |
| **Vitest** (^4) + **Testing Library**   | 단위·컴포넌트 테스트                | [테스트 가이드](../14-testing/테스트-가이드.md)    |
| **MSW** (^2)                            | 네트워크 목킹 (테스트·개발 공용)    | [테스트 가이드](../14-testing/테스트-가이드.md)    |

> 정확한 버전 범위는 [package.json](../../package.json)이 정본입니다 — README·docs는 버전을 복사하지 않습니다 (Dependabot이 `package.json`만 갱신하므로 사본은 반드시 어긋납니다).

> 💡 **sonner는 설치하지 않습니다.** HTTP는 `src/shared/lib/axios.ts`의 공용 `axiosInstance`(Bearer 자동 첨부·401 갱신 인터셉터)를 표준으로 사용하고, 토스트는 `@itandsy/design-system`의 `toast()`를 사용합니다(DS 내부가 sonner 기반입니다).

자세한 사용법: [주요-라이브러리.md](./주요-라이브러리.md)

---

## 🔧 선택적 라이브러리

프로젝트 필요에 따라 추가할 수 있는 라이브러리입니다.

### 사내 디자인 시스템 서브엔트리

`@itandsy/design-system`의 차트·에디터는 서브엔트리로 분리되어 있어, 사용할 때만 peer 의존성을 직접 설치합니다.

- **`@itandsy/design-system/charts`** — 차트 컴포넌트 (`pnpm add recharts` 필요)
- **`@itandsy/design-system/editor`** — 어드민 에디터 (`pnpm add @tiptap/react @tiptap/starter-kit` 등 필요)

자세한 내용: [@itandsy/design-system 가이드](./optional/itandsy-design-system.md)

### 기타 추천 라이브러리

프로젝트 요구사항에 따라 추가 고려:

| 라이브러리      | 용도          | 설치 명령                |
| --------------- | ------------- | ------------------------ |
| `date-fns`      | 날짜 처리     | `pnpm add date-fns`      |
| `es-toolkit`    | 유틸리티 함수 | `pnpm add es-toolkit`    |
| `framer-motion` | 애니메이션    | `pnpm add framer-motion` |

---

## 📋 라이브러리 추가 가이드

### 1. 라이브러리 설치

```bash
pnpm add <library-name>
```

### 2. 타입 정의 설치 (필요시)

```bash
pnpm add -D @types/<library-name>
```

### 3. 문서화 (권장)

새 라이브러리를 추가한 경우:

1. **주요 라이브러리**: `docs/09-libraries/주요-라이브러리.md`에 추가
2. **선택적 라이브러리**: `docs/09-libraries/optional/`에 별도 파일 생성
3. **Quick Start**: 중요한 경우 `docs/01-onboarding/Quick-Start.md`에 언급

### 4. 사용 패턴 정의

- 컴포넌트에서 어떻게 사용할지 예시 작성
- 주의사항 및 Best Practice 정리
- 관련 설정 파일 업데이트 (필요시 — `next.config.mjs`의 `optimizePackageImports` 등)

---

## ⚠️ 라이브러리 선택 원칙

### DO ✅

- **프로젝트 요구사항에 맞는 라이브러리 선택**
- **유지보수가 활발한 라이브러리 우선**
- **타입 정의가 제공되는 라이브러리 선호**
- **번들 사이즈 고려** (가벼운 대안이 있다면 검토)
- **React 19 / Next.js 16 호환 여부 확인** (peer 의존성에 React 19 포함 확인)

### DON'T ❌

- **중복 기능의 라이브러리 설치 지양** (예: axios `axiosInstance`가 표준인데 다른 HTTP 클라이언트 추가 설치)
- **오래된 라이브러리 피하기** (최근 1년 이내 업데이트 확인)
- **과도한 라이브러리 의존 지양** (직접 구현 가능한 간단한 기능)
- **디자인 시스템에 이미 있는 컴포넌트를 새로 만들거나 다른 UI 킷으로 대체 지양**

---

## 📚 관련 문서

- [주요 라이브러리 상세 가이드](./주요-라이브러리.md)
- [@itandsy/design-system 가이드](./optional/itandsy-design-system.md)
- [TanStack Query 사용법](../08-state-management/TanStack-Query-사용법.md)
- [Zustand 스토어 규칙](../08-state-management/Zustand-스토어-규칙.md)

---

**최종 업데이트**: 2026년 7월 16일
