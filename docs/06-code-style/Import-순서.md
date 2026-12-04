# Import 순서 규칙

📍 **위치**: [홈](../00-README.md) > [코드 스타일](../06-code-style/) > Import 순서

---

## 📋 목차

1. [기본 Import 순서](#기본-import-순서)
2. [복잡한 파일의 Import 섹션 구분 (권장)](#복잡한-파일의-import-섹션-구분-권장)
3. [Import 순서 요약표](#import-순서-요약표)
4. [타입 Import 규칙](#타입-import-규칙)
5. [ESLint 자동 정렬 설정](#eslint-자동-정렬-설정)

---

## 기본 Import 순서

```typescript
// 1. React & Next.js
import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";

// 2. 외부 라이브러리 (cn도 @itandsy/design-system에서 import — 직접 구현하지 않습니다)
import { useQuery } from "@tanstack/react-query";
import { Button, Dialog, cn } from "@itandsy/design-system";

// 3. Shared
import { API_BASE_URL } from "@/shared/constants/api.constant";
import { formatDate } from "@/shared/utils/format.util";

// 4. Entities
import { useMeQuery } from "@/entities/user";

// 5. Features
import { useLoginMutation } from "@/features/auth";

// 6. Layouts
import ConditionalLayout from "@/layouts/ConditionalLayout";
import Header from "@/layouts/Header";

// 7. Assets (SVG는 SVGR로 React 컴포넌트가 되므로 PascalCase)
import ChatIcon from "@/assets/icons/chat.svg";
import heroBanner from "@/assets/images/hero-banner.png";

// 8. 상대경로 (같은 슬라이스/폴더 내부 ./ 만 허용 — ../ 금지)
import { LoginForm } from "./LoginForm";
```

---

## 복잡한 파일의 Import 섹션 구분 (권장)

10개 이상의 import가 있거나 복잡한 파일의 경우 구분선 주석을 사용합니다:

```typescript
// ============================================
// 1. React & Next.js
// ============================================
import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";

// ============================================
// 2. 외부 라이브러리
// ============================================
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button, TextBox, Dialog, toast, cn } from "@itandsy/design-system";

// ============================================
// 3. Shared (공통 리소스)
// ============================================
import { API_BASE_URL } from "@/shared/constants/api.constant";
import { setCookie, getCookie, deleteCookie } from "@/shared/utils/cookie.util";
import { formatDate } from "@/shared/utils/format.util";

// ============================================
// 4. Entities (도메인 조회/표현)
// ============================================
import { useMeQuery, type User } from "@/entities/user";
import { usePostsQuery, PostCard } from "@/entities/post";

// ============================================
// 5. Features (액션)
// ============================================
import { useLoginMutation } from "@/features/auth";
import { ChatContainer, ChatInput, useSendChatMessageMutation } from "@/features/chat";

// ============================================
// 6. Layouts
// ============================================
import ConditionalLayout from "@/layouts/ConditionalLayout";
import Header from "@/layouts/Header";
import Footer from "@/layouts/Footer";

// ============================================
// 7. Assets
// ============================================
import ChatIcon from "@/assets/icons/chat.svg";
import CloseIcon from "@/assets/icons/close.svg";
import heroBanner from "@/assets/images/hero-banner.png";
```

---

## Import 순서 요약표

| 순서 | 카테고리        | 예시                                                         |
| ---- | --------------- | ------------------------------------------------------------ |
| 1    | React & Next.js | `react`, `next/image`, `next/navigation`                     |
| 2    | 외부 라이브러리 | `@tanstack/react-query`, `@itandsy/design-system`, `zustand` |
| 3    | Shared          | `@/shared/utils`, `@/shared/constants`                       |
| 4    | Entities        | `@/entities/user`, `@/entities/post`                         |
| 5    | Features        | `@/features/auth`, `@/features/chat`                         |
| 6    | Layouts         | `@/layouts/Header`, `@/layouts/Footer`                       |
| 7    | App             | `@/app/providers/Providers`                                  |
| 8    | Assets          | `@/assets/icons`, `@/assets/images`                          |
| 9    | 상대경로        | `./LoginForm` (같은 슬라이스/폴더 내부만, `../` 금지)        |

---

## 타입 Import 규칙

- 타입 import는 `import type` 구문을 사용합니다
- 타입은 해당 카테고리 내에서 일반 import 다음에 배치합니다

```typescript
// ✅ 올바른 타입 import
import { useMeQuery } from "@/entities/user";
import type { User } from "@/entities/user";
import type { ExampleFormProps } from "./ExampleForm.type";

// ❌ 잘못된 타입 import (import type 없음)
import { User } from "@/entities/user";
```

---

## ESLint 자동 정렬 설정

이 프로젝트는 `eslint-plugin-simple-import-sort`로 자동 정렬합니다. 실물 설정(`eslint.config.mjs`)의 그룹이 위 순서표의 정본입니다.

```javascript
// eslint.config.mjs (발췌)
"simple-import-sort/imports": [
  "error",
  {
    groups: [
      ["^react$", "^react/", "^react-dom$", "^react-dom/", "^next$", "^next/"], // 1. React & Next.js
      ["^@?\\w"],       // 2. 외부 라이브러리
      ["^@/shared"],    // 3. Shared
      ["^@/entities"],  // 4. Entities
      ["^@/features"],  // 5. Features
      ["^@/layouts"],   // 6. Layouts
      ["^@/app"],       // 7. App
      ["^@/assets"],    // 8. Assets
      ["^\\."],         // 9. 상대경로 (같은 슬라이스 ./ 만)
    ],
  },
],
"simple-import-sort/exports": "error",
```

검사는 `pnpm lint`로 실행합니다. Next.js 16에서 `next lint`는 폐지되어 ESLint를 직접 실행합니다 (`package.json`의 `lint` 스크립트가 `eslint`).

---

**관련 문서**:

- [컴포넌트 구조](./컴포넌트-구조.md)
- [ESLint / Prettier 설정](../10-tooling/ESLint-Prettier-설정.md)

**최종 업데이트**: 2026년 7월 16일
