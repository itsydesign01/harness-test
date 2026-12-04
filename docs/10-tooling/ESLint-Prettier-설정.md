# ESLint / Prettier 설정

📍 **위치**: [홈](../00-README.md) > [개발 도구](../10-tooling/) > ESLint / Prettier 설정

---

## 📋 목차

1. [구버전과 달라진 점](#-구버전과-달라진-점)
2. [ESLint 설정](#-eslint-설정)
3. [Prettier 설정](#-prettier-설정)
4. [명령어](#-명령어)
5. [권장 패키지](#-권장-패키지)
6. [git 훅 (husky)](#-git-훅-husky)
7. [ignore 설정](#-ignore-설정)
8. [VS Code 연동](#-vs-code-연동)

---

## 🎯 구버전과 달라진 점

| 항목        | 구 (React 보일러플레이트)       | 신 (이 보일러플레이트)                                            |
| ----------- | ------------------------------- | ----------------------------------------------------------------- |
| ESLint      | v8, `.eslintrc.js`              | **v9, `eslint.config.mjs` (Flat Config)**                         |
| 린트 실행   | `next lint`                     | **`eslint` 직접 실행** (Next 16에서 폐지)                         |
| ignore      | `.eslintignore`                 | **설정 배열 첫 원소의 `{ ignores: [...] }`** (v9에서 파일 미지원) |
| Tailwind    | v3, `tailwind.config` 기반 정렬 | **v4 CSS-first, `tailwindStylesheet` 지정**                       |
| 패키지 관리 | npm                             | **pnpm**                                                          |

```bash
# ❌ Next 16에서 제거됨
next lint

# ✅ ESLint를 직접 실행
pnpm lint
```

---

## 📚 ESLint 설정

ESLint 9 Flat Config입니다. 실제 파일: [`eslint.config.mjs`](../../eslint.config.mjs) (약 450줄)

`defineConfig()`·`globalIgnores()` 같은 헬퍼는 쓰지 않고 **평범한 배열 리터럴**을 `export default` 합니다.
배열의 **순서가 곧 적용 순서**라, 뒤에 오는 설정 객체가 앞의 같은 규칙을 덮어씁니다.

```javascript
// eslint.config.mjs — 골격 발췌 (규칙 본문은 생략)
import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";
import jsxA11y from "eslint-plugin-jsx-a11y";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import unicorn from "eslint-plugin-unicorn";

const eslintConfig = [
  // 1) 전역 무시 경로 — .eslintignore 대체
  {
    ignores: [
      "dist/**",
      "build/**",
      "public/**",
      ".next/**",
      "*.config.js",
      "*.config.mjs",
      "*.config.ts",
      "*.config.mts",
      "**/*.tsbuildinfo",
      "coverage/**",
      "next-env.d.ts",
      ".claude/**",
      "scripts/**",
    ],
  },

  // 2) Next.js 정본 (react / react-hooks / @typescript-eslint / @next 플러그인 등록)
  ...coreWebVitals,
  ...typescript,

  // 3) 접근성 — 플러그인은 위에서 이미 등록되므로 rules만 얹는다 (재등록 시 ConfigError)
  { files: ["src/**/*.{jsx,tsx}"], rules: jsxA11y.flatConfigs.recommended.rules },

  // 4) 커스텀 플러그인 + 전역 규칙 (프로젝트 전체에 적용)
  {
    plugins: { "simple-import-sort": simpleImportSort, unicorn },
    rules: {/* React·TypeScript·네이밍·import 정렬·상대경로 금지 … */},
  },

  // 5) 파일별 오버라이드 — files/ignores로 대상을 좁혀 규칙을 덧씌운다
  { files: ["**/*.test.{ts,tsx}", "**/*.spec.{ts,tsx}"], rules: {} }, //   테스트 완화
  { files: ["src/app/**/*.tsx" /* … */], rules: {} }, //                   컴포넌트 = 화살표 함수
  { files: ["src/app/**/layout.tsx", "src/app/**/page.tsx"], rules: {} }, // Next 특수 파일 예외
  { files: ["src/shared/**/*.{ts,tsx}"], rules: {} }, //                   레이어 의존성
  { files: ["src/**/hooks/**/*.ts"], rules: {} }, //                       파일명 케이스
];

export default eslintConfig;
```

### 배열 구성 순서와 강제 항목

| 순서 | 블록                                 | 강제하는 것                                                                                                                                                                                                                   |
| ---- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | `{ ignores: [...] }`                 | 린트 대상 제외 — [ignore 설정](#-ignore-설정) 참고                                                                                                                                                                            |
| 2    | `...coreWebVitals` / `...typescript` | Next.js 정본 규칙 + 플러그인 등록 (react, react-hooks, @next, @typescript-eslint)                                                                                                                                             |
| 3    | jsx-a11y recommended                 | `src/**/*.{jsx,tsx}`에 접근성 recommended **전체** 적용 (Next 기본은 일부 규칙만 포함)                                                                                                                                        |
| 4    | 전역 규칙                            | `no-explicit-any`·`no-non-null-assertion` **error**, `react-hooks/exhaustive-deps` **error**, `react/jsx-handler-names`(핸들러 `handle*` / prop `on*`), `consistent-type-imports` warn, `../` 상대경로 전면 금지, import 정렬 |
| 5    | 파일별 오버라이드                    | 컴포넌트 파일 **default export 전용 + 화살표 함수**, 유틸·API·훅·타입 파일 **named export 전용**, FSD 레이어 의존성, 파일명 케이스                                                                                            |

- **import 정렬 그룹**(`simple-import-sort/imports`): React/Next → 외부 라이브러리(`@itandsy/design-system` 포함) → `@/shared` → `@/entities` → `@/features` → `@/layouts` → `@/app` → `@/assets` → 상대경로
- **레이어 의존성**(`app → layouts → features → entities → shared`): 각 레이어에 `no-restricted-imports` 오버라이드가 걸려 있어 상위 레이어를 import하면 에러입니다. 다른 슬라이스의 **내부 파일** import도 금지(배럴 `@/entities/<슬라이스>`만 허용)입니다.
- **파일명 케이스**(`unicorn/filename-case`): 컴포넌트 `pascalCase`(App Router 예약 파일명은 예외), 훅·유틸·API·스토어·스키마·상수·설정·타입 `kebabCase`

### 규칙을 추가하려면

Flat Config는 배열이므로, **배열 뒤쪽에 설정 객체를 하나 더 얹으면** 됩니다. 플러그인은 위에서 이미 등록되어 있으니 `plugins` 선언 없이 `rules`만 쓰세요.

```javascript
// eslint.config.mjs — 규칙 추가 예시
const eslintConfig = [
  { ignores: [/* … */] },
  ...coreWebVitals,
  ...typescript,
  { files: ["src/**/*.{jsx,tsx}"], rules: jsxA11y.flatConfigs.recommended.rules },
  {
    plugins: { "simple-import-sort": simpleImportSort, unicorn },
    rules: {/* 기존 전역 규칙 */},
  },

  // ⬇️ 여기에 추가 — 전체 적용 (실물 config에 없는 규칙을 새로 얹는 예)
  {
    rules: {
      eqeqeq: ["error", "always"],
    },
  },

  // ⬇️ 특정 경로만 완화하려면 files로 좁힌다
  {
    files: ["src/entities/**/*.type.ts"],
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
];
```

> ⚠️ **이미 선언된 규칙은 뒤에 다시 얹지 마세요.** 배열 뒤가 이기므로, 예컨대 실물에 이미 있는
> `no-console`(`["warn", { allow: ["warn", "error", "info"] }]`)을 뒤 블록에서 다시 선언하면 기존 옵션이
> **통째로 대체**됩니다. 기존 규칙을 조정할 때는 새 블록을 추가하지 말고 원래 선언된 자리에서 옵션을 수정하세요.

> ⚠️ `no-restricted-imports`를 재정의할 때는 주의하세요. Flat Config는 같은 규칙을 **통째로 대체**하므로,
> 레이어 오버라이드에서 이 규칙을 다시 쓰면 `../*` 금지 패턴(`noParentRelativeImport`)을 반드시 함께 나열해야
> 상대경로 정책이 유지됩니다. 실물 config가 그렇게 되어 있습니다.

💡 **React Compiler와 lint의 관계**: 이 프로젝트는 React Compiler가 켜져 있습니다(`next.config.mjs`의 `reactCompiler: true`). 컴파일러는 **React 규칙을 어긴 컴포넌트를 조용히 건너뛰므로**(빌드는 통과하고 최적화만 사라진다), `react-hooks` 규칙이 실질적인 방어선입니다. 실물 config는 컴파일러 대응 규칙 `react-hooks/set-state-in-effect`·`react-hooks/refs`를 **warn**으로 켜 두었습니다 — 기존 정상 패턴까지 강하게 막는 편이라 점진 적용 중이며, 신규 코드에서는 경고를 무시하지 말고 해소하세요. `rules-of-hooks` 등 나머지 `react-hooks` 규칙은 `core-web-vitals`에 이미 포함되어 있습니다.

---

## 📚 Prettier 설정

실제 파일: [`.prettierrc.json`](../../.prettierrc.json)

```json
{
  "plugins": ["prettier-plugin-tailwindcss"],
  "tailwindStylesheet": "./src/app/globals.css",
  "tailwindFunctions": ["cn", "tv"],
  "semi": true,
  "singleQuote": false,
  "tabWidth": 2,
  "printWidth": 120,
  "trailingComma": "es5",
  "bracketSpacing": true,
  "bracketSameLine": false,
  "arrowParens": "always",
  "endOfLine": "lf",
  "quoteProps": "as-needed",
  "proseWrap": "preserve"
}
```

### 옵션 해설

| 옵션                 | 값                            | 설명                                                                                  |
| -------------------- | ----------------------------- | ------------------------------------------------------------------------------------- |
| `plugins`            | `prettier-plugin-tailwindcss` | Tailwind 클래스 자동 정렬                                                             |
| `tailwindStylesheet` | `./src/app/globals.css`       | **Tailwind v4 필수** — config 파일이 없으므로 CSS 진입점을 플러그인에 알려줘야 합니다 |
| `tailwindFunctions`  | `["cn", "tv"]`                | `cn()`/`tv()` 인자 문자열 안의 클래스도 정렬                                          |
| `semi`               | `true`                        | 세미콜론 항상 사용                                                                    |
| `singleQuote`        | `false`                       | 큰따옴표(`"`) 사용                                                                    |
| `tabWidth`           | `2`                           | 들여쓰기 2칸                                                                          |
| `printWidth`         | `120`                         | 한 줄 최대 120자                                                                      |
| `trailingComma`      | `"es5"`                       | ES5에서 유효한 위치(배열·객체 등)에만 후행 콤마 — 함수 인자에는 붙이지 않음           |
| `bracketSpacing`     | `true`                        | 객체 리터럴 중괄호 안쪽에 공백 (`{ a: 1 }`)                                           |
| `bracketSameLine`    | `false`                       | JSX 여는 태그의 `>`를 마지막 prop 줄에 붙이지 않고 다음 줄로 내림                     |
| `arrowParens`        | `"always"`                    | 화살표 함수 인자에 항상 괄호 (`(x) => x`)                                             |
| `endOfLine`          | `"lf"`                        | 줄바꿈 LF 고정 (OS 간 diff 오염 방지)                                                 |
| `quoteProps`         | `"as-needed"`                 | 객체 키는 필요할 때만 따옴표                                                          |
| `proseWrap`          | `"preserve"`                  | 마크다운 본문 줄바꿈을 임의로 재배치하지 않음                                         |

💡 Tailwind v4는 CSS-first라 `tailwind.config.{js,ts}`가 없습니다. `tailwindStylesheet`가 가리키는 `globals.css`가 `@import "@itandsy/design-system/theme.css"`로 디자인 토큰을 공급하므로, `bg-primary-normal`·`pt-webResponsive-top`·`text-body1-normal-bold` 같은 토큰 유틸도 정렬 대상으로 인식됩니다. `cn`은 `@itandsy/design-system`의 것을 사용하고, variant 유틸은 CVA가 아니라 **tailwind-variants(`tv`)** 입니다.

---

## 🔍 명령어

모든 명령은 pnpm 기준입니다. (`package.json`의 `scripts` 참조 — 아래 주석이 실제 스크립트 정의입니다)

```bash
pnpm lint                # eslint .
pnpm lint:fix            # eslint . --fix
pnpm format              # prettier --write "**/*.{js,jsx,ts,tsx,json,css,scss,md}"
pnpm format:check        # prettier --check "**/*.{js,jsx,ts,tsx,json,css,scss,md}"
pnpm type-check          # next typegen && tsc --noEmit && pnpm run type-check:optional
pnpm type-check:optional # tsc -p optional/tsconfig.json --noEmit
```

- `format`/`format:check`는 **프로젝트 전체가 아니라 글로브 한정**입니다. 글로브 밖의 파일(`.mjs`·`.yml` 등)은 검사되지 않습니다(아래 [git 훅](#-git-훅-husky)의 경고 참고).
- `type-check`는 앱 소스(`tsconfig.json`)와 **`optional/` 전용 프로그램**(`optional/tsconfig.json`)을 **연달아** 검사합니다. 루트 `tsconfig.json`이 `optional`을 `exclude`하기 때문에 두 번 돌려야 전부 검증됩니다.

```bash
# ❌ 구버전 습관
npm run lint
npx next lint

# ✅ 신버전
pnpm lint
```

---

## 📌 권장 패키지

이 보일러플레이트에는 **이미 모두 설치되어 있습니다.** 새 프로젝트를 꾸릴 때만 참고하세요.

```bash
# ESLint (v9 + Next 16 flat config)
pnpm add -D eslint eslint-config-next eslint-plugin-jsx-a11y eslint-plugin-simple-import-sort eslint-plugin-unicorn

# Prettier
pnpm add -D prettier prettier-plugin-tailwindcss
```

| 구버전에서 설치하던 패키지                                   | 신버전에서는                                                  |
| ------------------------------------------------------------ | ------------------------------------------------------------- |
| `@typescript-eslint/eslint-plugin` / `parser`                | ❌ 별도 설치 불필요 — `eslint-config-next/typescript`에 내장  |
| `eslint-plugin-import` / `eslint-import-resolver-typescript` | ❌ 별도 설치 불필요 — `eslint-config-next`가 필요한 만큼 포함 |
| `eslint-config-prettier`                                     | ❌ 설치하지 않음 — 아래 설명 참고                             |

> `eslint-plugin-jsx-a11y`는 `eslint-config-next`에도 들어 있지만, config에서 `jsxA11y.flatConfigs.recommended.rules`를
> 직접 import하려면 **직접 의존성**이 필요하므로 devDependencies에 명시합니다.
>
> `eslint-config-prettier`는 **설치하지 않습니다.** 이 config에는 들여쓰기·따옴표 같은 포맷 규칙이 없어
> Prettier와 충돌할 규칙 자체가 없기 때문입니다. 포맷은 Prettier가 단독으로 담당합니다.

---

## 📌 git 훅 (husky)

`.husky/`에 훅 3개가 있습니다. 설치는 `pnpm install` 시 `prepare: husky` 스크립트가 자동 처리합니다.

| 훅           | 실행                    | 검사 범위                                       |
| ------------ | ----------------------- | ----------------------------------------------- |
| `pre-commit` | `pnpm exec lint-staged` | 스테이징된 파일만 (eslint --fix + prettier)     |
| `commit-msg` | `pnpm exec commitlint`  | 커밋 메시지 형식 (`타입: 내용 (#N)`, 타입 13종) |
| `pre-push`   | `pnpm run type-check`   | 저장소 전체 타입 검사 (앱 + `optional/`)        |

### pre-commit — lint-staged

커밋 시점에 변경 파일만 검사합니다. (`package.json`의 `lint-staged` 참조)

```jsonc
// package.json (실물)
"lint-staged": {
  "*.{js,jsx,ts,tsx}": ["eslint --fix", "prettier --write"],
  "*.{json,css,scss,md}": ["prettier --write"]
}
```

- 코드 파일: ESLint 자동 수정 후 Prettier 포맷. `--max-warnings`는 걸려 있지 않아 **경고는 커밋을 막지 않습니다**(에러만 차단)
- 그 외 파일(json/css/scss/md): Prettier 포맷만 수행

> ⚠️ 글로브에 `mjs`·`yml`/`yaml`이 없어 `next.config.mjs`·`eslint.config.mjs`·`postcss.config.mjs`·
> 워크플로 yaml은 pre-commit에서도, `pnpm format:check`(글로브 `js,jsx,ts,tsx,json,css,scss,md`)에서도
> 포맷 검증을 받지 않습니다. 설정 파일까지 검증하려면 양쪽 글로브에 `mjs,yml,yaml`을 추가하세요.

---

## 📌 ignore 설정

### ESLint — 설정 배열의 `{ ignores: [...] }`로 일원화

```bash
# ❌ ESLint 9에서 더 이상 지원하지 않음
.eslintignore

# ✅ eslint.config.mjs 배열 첫 원소의 { ignores: [...] }에 추가
```

```javascript
// eslint.config.mjs (실물)
{
  ignores: [
    "dist/**",
    "build/**",
    "public/**",
    ".next/**",
    // 루트 설정 파일만 제외한다 (src/**/config/*.config.ts 는 검사 대상)
    "*.config.js",
    "*.config.mjs",
    "*.config.ts",
    "*.config.mts",
    "**/*.tsbuildinfo",
    "coverage/**",
    "next-env.d.ts",
    ".claude/**", // Claude Code 훅/설정 스크립트 — 앱 소스가 아님
    "scripts/**", // 빌드/유틸 스크립트
  ],
}
```

`node_modules/`와 `.git/`은 ESLint가 기본으로 무시하므로 선언하지 않습니다.

### Prettier — `.prettierignore` (그대로 사용)

```
# .prettierignore (실물)
# Dependencies
node_modules
.pnp
.pnp.js

# Testing
coverage

# Next.js
.next
out
build
dist

# Misc
.DS_Store
*.pem

# Debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Local env files
.env*.local

# Vercel
.vercel

# TypeScript
*.tsbuildinfo
next-env.d.ts

# Package manager
package-lock.json
yarn.lock
pnpm-lock.yaml

# Claude Code 하네스 스크립트 — 포맷 제외 (글로벌 사본과 드리프트 방지)
.claude
```

- 마지막 `.claude` 줄은 하네스 스크립트(커맨드·훅·워크플로우)를 **글로벌 사본과 동기 상태로 유지**하기 위한 것입니다. 이쪽만 포맷하면 글로벌 원본과 diff가 생겨 동기화가 깨집니다. (ESLint 쪽 `ignores`에도 같은 이유로 `.claude/**`가 있습니다)

---

## 💡 VS Code 연동

저장 시 Prettier 포맷 + ESLint 자동 수정이 동작하도록 워크스페이스 설정(`.vscode/settings.json`)이 포함되어 있습니다.

```jsonc
// .vscode/settings.json (핵심만 발췌)
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit",
  },
}
```

전체 설정과 익스텐션 목록은 [VS Code 설정](./VS-Code-설정.md) 문서를 확인하세요.

---

**관련 문서**:

- [VS Code 설정](./VS-Code-설정.md)
- [컴포넌트 구조](../06-code-style/컴포넌트-구조.md)

**최종 업데이트**: 2026년 8월 21일
