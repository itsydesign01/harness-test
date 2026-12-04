# API 네이밍 규칙

📍 **위치**: [홈](../00-README.md) > [네이밍 규칙](../03-naming-conventions/) > API 네이밍

---

## 📋 목차

- [API 함수 네이밍](#-api-함수-네이밍)
- [axios 기반 구현 패턴](#-axios-기반-구현-패턴)
- [API 타입 네이밍](#-api-타입-네이밍)
- [네이밍 패턴](#-네이밍-패턴)
- [파일 구조](#-파일-구조)

---

## 🎯 API 함수 네이밍

패턴: `동작 + 엔티티 + 조건`

> 이 보일러플레이트의 API 레이어는 `src/shared/lib/axios.ts`의 **`axiosInstance`(axios)** 기반입니다. 함수 시그니처 네이밍은 HTTP 클라이언트와 무관하게 아래 규칙을 따르세요.

### 유저 API (entities/user/user.api.ts — 조회)

```typescript
export const getMe = async (): Promise<User> => { ... }
export const getUserProfile = async (userId: string): Promise<UserProfile> => { ... }
```

### 채팅 API (features/chat/chat.api.ts — 변경)

```typescript
export const deleteChatSession = async (sessionId: string): Promise<void> => { ... }
export const sendChatMessage = async (data: SendMessageRequest): Promise<ChatMessage> => { ... }
```

### 게시글 API (entities/post/post.api.ts 조회 + features/post/post.api.ts 변경)

```typescript
// entities/post/post.api.ts — 조회 (GET)
export const getPosts = async (params: GetPostsRequest): Promise<GetPostsResponse> => { ... }
export const getPostById = async (id: string): Promise<Post> => { ... }

// features/create-post 등 — 변경 (POST/PUT/DELETE)
export const createPost = async (data: CreatePostRequest): Promise<Post> => { ... }
export const updatePost = async (id: string, data: UpdatePostRequest): Promise<Post> => { ... }
export const deletePost = async (id: string): Promise<void> => { ... }
```

---

## 🔍 axios 기반 구현 패턴

API 함수는 공용 `axiosInstance`를 import해서 작성합니다. baseURL·인증 헤더(Bearer 자동 첨부)·401 토큰 갱신은 인스턴스의 인터셉터가 처리하므로 함수에서는 경로와 타입만 다룹니다.

```typescript
// entities/user/user.api.ts (실물 발췌)
import { API_ENDPOINTS } from "@/shared/constants";
import { axiosInstance } from "@/shared/lib/axios";
import type { ApiResponse } from "@/shared/types/common.type";

import type { User, UserProfile } from "./user.type";

/** 현재 로그인한 유저 정보 조회 */
export const getMe = async (): Promise<User> => {
  const { data } = await axiosInstance.get<ApiResponse<User>>(API_ENDPOINTS.AUTH.ME);
  return data.data;
};

/**
 * 유저 프로필 상세 조회
 *
 * axios는 경로를 인코딩하지 않으므로 동적 세그먼트는 직접 인코딩한다
 * (`me/settings` 같은 값이 그대로 들어가면 다른 엔드포인트를 호출하게 된다).
 */
export const getUserProfile = async (userId: string): Promise<UserProfile> => {
  const { data } = await axiosInstance.get<ApiResponse<UserProfile>>(
    API_ENDPOINTS.USER.DETAIL(encodeURIComponent(userId))
  );
  return data.data;
};
```

### 작성 규칙

| 항목            | 규칙                                                                    |
| --------------- | ----------------------------------------------------------------------- |
| HTTP 클라이언트 | 항상 `axiosInstance` — `axios.create`를 슬라이스에서 새로 만들지 않음   |
| 엔드포인트      | 하드코딩 대신 `API_ENDPOINTS` 상수 (`shared/constants/api.constant.ts`) |
| 응답 언래핑     | 공통 응답 포맷은 `ApiResponse<T>`로 받고 `data.data`를 반환             |
| 에러 처리       | 401 갱신·리다이렉트는 인터셉터가 담당 — 함수에서는 도메인 에러만 처리   |

```typescript
// ❌ 슬라이스에서 fetch/새 axios 인스턴스 직접 사용 — 인증 인터셉터를 우회함
const response = await fetch(`${BASE_URL}/posts`);

// ✅ 공용 axiosInstance 사용
const { data } = await axiosInstance.get<ApiResponse<Post[]>>("/posts");
```

---

## 📚 API 타입 네이밍

### 유저 타입 (entities/user/user.type.ts)

```typescript
export type User = { ... }
export type UserProfile = { ... }
```

### 채팅 타입 (features/chat/chat.api.type.ts)

```typescript
export type ChatSession = { ... }
export type SendMessageRequest = { ... }
export type ChatMessage = { ... }
```

### 게시글 타입 (entities/post/post.type.ts)

```typescript
export type Post = { ... }
export type GetPostsRequest = { ... }
export type GetPostsResponse = { ... }
export type CreatePostRequest = { ... }
export type UpdatePostRequest = { ... }
```

---

## 📌 네이밍 패턴

### 조회 (GET)

- `get + 엔티티 (복수형)`: 목록 조회
  - `getPosts`, `getChatSessions`
- `get + 엔티티 + By + 조건`: 단일 조회
  - `getPostById`, `getUserByEmail`
- `get + Current + 엔티티`: 현재 사용자/세션 조회
  - `getCurrentUserProfile`, `getCurrentSession`

### 생성 (POST)

- `create + 엔티티`
  - `createPost`, `createChatSession`

### 수정 (PUT/PATCH)

- `update + 엔티티`
  - `updatePost`, `updateUserProfile`
- `save + 엔티티` (생성 또는 수정)
  - `saveTermsAgreement`, `saveChatHistory`

### 삭제 (DELETE)

- `delete + 엔티티`
  - `deletePost`, `deleteChatSession`
- `withdraw + 엔티티` (회원탈퇴 등 특수 삭제)
  - `withdrawUser`

### 기타 동작

- `send + 엔티티`
  - `sendChatMessage`, `sendEmail`
- `verify + 엔티티`
  - `verifyEmail`, `verifyToken`

---

## 💡 파일 구조 (flat 슬라이스)

```
entities/[도메인]/            # 조회(GET)
├── [도메인].api.ts          # API 함수 (axiosInstance 기반)
├── [도메인].type.ts         # 도메인·API 타입
└── index.ts                 # re-export

features/[도메인]/            # 변경(POST/PUT/DELETE)
├── [도메인].api.ts          # 변경 API 함수 (필요시)
├── [도메인].mutation.ts     # mutation 훅
└── index.ts
```

### 예시

```
entities/user/
├── user.api.ts
├── user.query.ts
├── user.type.ts
└── index.ts
```

---

**관련 문서**:

- [TanStack Query 네이밍](./TanStack-Query-네이밍.md)
- [네이밍 규칙 총정리](./네이밍-규칙-총정리.md)
- [폴더 구조](../02-architecture/폴더-구조.md)
- [환경 변수](../07-nextjs-specific/환경-변수.md)

**최종 업데이트**: 2026년 7월 16일
