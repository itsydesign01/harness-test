새 feature를 Feature-Sliced Design으로 스캐폴딩해줘.

---

## 사전 확인 (반드시 먼저 질문)

스캐폴딩 전에 사용자에게 아래 항목을 확인할 것. 추측하여 임의로 생성 금지.

1. **필요한 동작**: 이 도메인에 어떤 동작이 필요한가? (예: 목록조회, 상세조회, 생성, 수정, 삭제 중 해당하는 것)
2. **라우트 경로**: `app/` 안에 페이지를 어디에 만들 것인가? (예: `app/(main)/inquiry/page.tsx`)
3. **라우트 그룹**: 기존 라우트 그룹이 있으면 어디에 넣을지 (예: `(main)`, `(auth)`)

사용자 답변을 받은 후에만 스캐폴딩을 진행한다.

## 생성할 구조

슬라이스는 **세그먼트 폴더 없이 flat**이다 (`api/`·`hooks/query/`·`types/` 같은 하위 폴더 금지). **조회(GET)는 entities, 변경(POST/PUT/DELETE)은 features**로 나눈다.

### 1-a. Entity 슬라이스: `entities/$ARGUMENTS/` — 조회 동작이 있을 때만

```
entities/[domain]/
├── [domain].api.ts        # 조회 API 호출 함수 (빈 함수 + TODO)
├── [domain].query.ts      # useXxxQuery 훅 — 파일 상단 "use client"
├── [domain].type.ts       # 도메인 타입 + 조회 요청/응답 타입
└── index.ts               # public API (barrel)
```

### 1-b. Feature 슬라이스: `features/$ARGUMENTS/` — 변경 동작이 있을 때만

```
features/[domain]/
├── [domain].api.ts        # 변경 API 호출 함수 (빈 함수 + TODO)
├── [domain].mutation.ts   # useXxxMutation 훅 — 파일 상단 "use client"
├── [domain].type.ts       # 변경 요청/응답 타입 — 필요할 때만
└── index.ts               # public API (barrel)
```

- 컴포넌트는 슬라이스 루트에 `PascalCase.tsx`로 둔다 (`/design`에서 생성)
- 슬라이스 전용 상수가 필요하면 `[domain].constant.ts`를 슬라이스 루트에 둔다
- `[domain]` 부분은 kebab-case (eslint `unicorn/filename-case`가 error로 강제)

### 2. App 라우트: `app/[라우트 경로]/page.tsx`

- Server Component로 생성 (page.tsx에 `"use client"` 금지)
- `metadata` export 포함
- 본문은 TODO 주석만 (/design에서 구현)

## 규칙

- 모든 파일에 TSDoc 주석
- `shared/constants/query-keys.constant.ts`에 해당 도메인 Query Key 추가 (사용자가 지정한 동작에 맞는 키만)
- API 함수명: `get/create/update/delete + 엔티티` (예: `getPosts`, `createPost`)
- Query 훅: `use + 엔티티 + Query` (예: `usePostsQuery`) — `entities/[domain]/[domain].query.ts`
- Mutation 훅: `use + 동작 + 엔티티 + Mutation` (예: `useCreatePostMutation`) — `features/[domain]/[domain].mutation.ts`
- 조회 훅을 features에, 변경 훅을 entities에 두지 않는다 (`docs/02-architecture/Hooks-폴더-구조.md`)
- re-export는 `index.ts`에서 named export로 통일
- **사용자가 지정하지 않은 동작의 API/훅/타입은 생성하지 않는다**

## 완료 후

> "스캐폴딩이 완료되었습니다. UI를 구현하려면 `/design [Figma URL]`을 실행해주세요."

Feature: $ARGUMENTS
