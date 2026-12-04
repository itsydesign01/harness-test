# VS Code 설정

📍 **위치**: [홈](../00-README.md) > [개발 도구](../10-tooling/) > VS Code 설정

---

## 📋 목차

1. [워크스페이스 설정](#-워크스페이스-설정)
2. [추천 익스텐션](#-추천-익스텐션)
3. [Tailwind CSS IntelliSense (v4)](#-tailwind-css-intellisense-v4)
4. [TypeScript 설정 팁](#-typescript-설정-팁)
5. [유용한 단축키](#-유용한-단축키)

---

## 🎯 워크스페이스 설정

이 보일러플레이트에는 아래 설정이 이미 포함되어 있습니다. 실제 파일: [`.vscode/settings.json`](../../.vscode/settings.json)

```jsonc
// .vscode/settings.json
{
  "tailwindCSS.experimental.classRegex": [
    ["cn\\(([^)]*)\\)", "(?:'|\"|`)([^\"'`]*)(?:'|\"|`)"],
    ["cva\\(([^)]*)\\)", "[\"'`]([^\"'`]*).*?[\"'`]"],
  ],
  "tailwindCSS.includeLanguages": {
    "typescript": "javascript",
    "typescriptreact": "javascript",
  },
  "editor.quickSuggestions": {
    "strings": true,
  },
  "css.validate": false,
  "tailwindCSS.validate": true,
  "files.associations": {
    "*.css": "tailwindcss",
  },
  "typescript.preferences.importModuleSpecifier": "non-relative",
  "typescript.suggest.autoImports": true,
  "javascript.preferences.importModuleSpecifier": "non-relative",
  "javascript.suggest.autoImports": true,
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit",
  },
  "editor.wordWrap": "on",
  "editor.wordWrapColumn": 120,
  "eslint.validate": ["javascript", "javascriptreact", "typescript", "typescriptreact"],
  "[typescript]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode",
  },
  "[typescriptreact]": {
    "editor.defaultFormatter": "esbenp.prettier-vscode",
  },
  "[jsonc]": {
    "editor.defaultFormatter": "vscode.json-language-features",
  },
}
```

### 핵심 설정 해설

| 설정                                                | 값               | 이유                                                                                 |
| --------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------ |
| `editor.formatOnSave` + `defaultFormatter`          | Prettier         | 저장 시 자동 포맷                                                                    |
| `editor.codeActionsOnSave` → `source.fixAll.eslint` | `"explicit"`     | 저장 시 ESLint 자동 수정 (ESLint 9 flat config 대응 익스텐션 필요)                   |
| `css.validate`                                      | `false`          | Tailwind v4의 `@theme`·`@import "tailwindcss"` 등을 기본 CSS 검증기가 몰라 경고 발생 |
| `files.associations` → `*.css`                      | `"tailwindcss"`  | CSS 파일을 Tailwind 언어 모드로 열어 v4 문법 하이라이트/자동완성                     |
| `typescript.preferences.importModuleSpecifier`      | `"non-relative"` | 자동 import 시 `../../..` 대신 경로 별칭 `@/*` 사용                                  |
| `tailwindCSS.experimental.classRegex`               | `cn()` 등        | 유틸 함수 인자 문자열 안에서도 클래스 자동완성                                       |

---

## 📚 추천 익스텐션

### 필수 익스텐션

| 익스텐션                                                    | 용도                                   |
| ----------------------------------------------------------- | -------------------------------------- |
| **ESLint** (`dbaeumer.vscode-eslint`)                       | 코드 린팅 (flat config 자동 인식)      |
| **Prettier** (`esbenp.prettier-vscode`)                     | 코드 포매팅                            |
| **Tailwind CSS IntelliSense** (`bradlc.vscode-tailwindcss`) | Tailwind v4 자동완성 (v0.14 이상 권장) |

### 권장 익스텐션

| 익스텐션              | 용도                    |
| --------------------- | ----------------------- |
| **Error Lens**        | 인라인 에러 표시        |
| **GitLens**           | Git 이력 확인           |
| **Auto Rename Tag**   | HTML/JSX 태그 자동 변경 |
| **Path Intellisense** | 경로 자동완성           |

### extensions.json

실제 파일: [`.vscode/extensions.json`](../../.vscode/extensions.json)

```json
{
  "recommendations": ["esbenp.prettier-vscode", "bradlc.vscode-tailwindcss"]
}
```

💡 ESLint 익스텐션은 recommendations 목록에 없지만, `settings.json`의 `eslint.validate`가 이를 전제하므로 반드시 설치하세요.

---

## 🔍 Tailwind CSS IntelliSense (v4)

### config 파일이 없습니다

Tailwind v4는 CSS-first입니다. `tailwind.config.{js,ts}` 대신 IntelliSense가 CSS 진입점(`src/app/globals.css`의 `@import "tailwindcss"`)을 자동 감지합니다. 디자인 토큰은 아래 import가 공급합니다.

```css
/* src/app/globals.css (실물 발췌) */
@layer theme, base, components, itandsy, utilities;

@import "tailwindcss";
@import "@itandsy/design-system/theme.css"; /* @theme 토큰 공급원 */
@import "@itandsy/design-system/styles.css" layer(itandsy); /* itandsy 레이어로 격리 */
```

따라서 `bg-primary-normal`, `text-label-normal`, `pt-webResponsive-top`, `text-body1-normal-bold`, `rounded-dialog`, `shadow-normal` 같은 **디자인 시스템 토큰 유틸이 자동완성에 그대로 잡힙니다.** 자동완성에 나오는 시맨틱 토큰을 우선 사용하세요.

### dark: variant는 쓰지 않습니다

```tsx
// ❌ dark: variant — 이 보일러플레이트에는 dark variant 배선 자체가 없음
<div className="bg-white dark:bg-gray-900" />

// ✅ 시맨틱 토큰 — :root[data-theme] CSS 변수 캐스케이드로 라이트/다크 자동 전환
<div className="bg-background-normal-normal text-label-normal" />
```

### cn() / tv() 안에서의 자동완성

- `cn()`(= `@itandsy/design-system`의 cn) 내부 문자열은 `tailwindCSS.experimental.classRegex` 설정으로 자동완성이 동작합니다.
- variant 유틸은 CVA가 아니라 **tailwind-variants(`tv`)** 를 사용합니다. `tv()` 내부 클래스 **정렬**은 Prettier 플러그인(`tailwindFunctions: ["cn", "tv"]`)이 처리하며, `tv()` 안에서 **자동완성**까지 원하면 classRegex에 아래 패턴을 추가하세요.

```json
["tv\\(([^)]*)\\)", "[\"'`]([^\"'`]*).*?[\"'`]"]
```

---

## 📌 TypeScript 설정 팁

### 자동 Import 활성화

워크스페이스 설정에 이미 포함되어 있습니다.

```jsonc
// .vscode/settings.json
{
  "typescript.suggest.autoImports": true,
  "javascript.suggest.autoImports": true,
}
```

### Import 경로 스타일 — 경로 별칭 `@/*`

자동 import가 상대 경로 대신 `tsconfig.json`의 경로 별칭을 사용하도록 설정되어 있습니다.

```jsonc
// .vscode/settings.json
{
  "typescript.preferences.importModuleSpecifier": "non-relative",
  "javascript.preferences.importModuleSpecifier": "non-relative",
}
```

```typescript
// ❌ 상대 경로 지옥
import { Button } from "../../../shared/ui/Button";

// ✅ 경로 별칭 (자동 import가 이 형태로 생성됨)
import { Button } from "@/shared/ui/Button";
```

---

## 💡 유용한 단축키

macOS는 `Ctrl` → `Cmd`로 읽으세요.

| 단축키             | 기능                            |
| ------------------ | ------------------------------- |
| `Ctrl + P`         | 빠른 파일 열기                  |
| `Ctrl + Shift + P` | 명령 팔레트                     |
| `Ctrl + .`         | Quick Fix (ESLint 자동 수정 등) |
| `Ctrl + D`         | 같은 단어 다중 선택             |
| `Alt + Shift + F`  | 파일 포매팅                     |
| `F2`               | 심볼 이름 변경 (리팩토링)       |
| `Ctrl + Shift + F` | 프로젝트 전체 검색              |

---

**관련 문서**:

- [ESLint / Prettier 설정](./ESLint-Prettier-설정.md)
- [Tailwind CSS 가이드](../06-code-style/Tailwind-CSS-가이드.md)

**최종 업데이트**: 2026년 8월 25일
