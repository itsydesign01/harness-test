/**
 * ESLint 9 Flat Config — 코드 컨벤션 규칙
 *
 * 📋 주요 기능:
 * - FSD Lite 아키텍처 레이어 의존성 검사
 * - 화살표 함수 + export 패턴 강제
 * - 네이밍 규칙 검사 (camelCase, PascalCase, UPPER_CASE)
 * - 파일명 네이밍 규칙 (컴포넌트 PascalCase / 훅·API·유틸 kebab-case)
 *
 * Next 16은 `next lint`가 제거되어 `eslint .`을 직접 호출한다(package.json scripts 참고).
 * eslint-config-next 16은 flat config 배열을 직접 export하므로 그대로 spread하고,
 * 커스텀 플러그인·규칙은 네이티브 flat 설정 객체로 얹는다.
 *
 * 🚀 사용법:
 *   pnpm lint         - 린트 검사
 *   pnpm lint:fix     - 자동 수정
 */
import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";
import jsxA11y from "eslint-plugin-jsx-a11y";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import unicorn from "eslint-plugin-unicorn";

// 상대경로 정책: 절대경로(@/) 기본, 같은 폴더 ./ 허용, ../ 는 전 레이어 금지.
// flat config는 동일 규칙을 통째로 대체하므로, no-restricted-imports를 재정의하는
// 레이어 오버라이드마다 이 패턴을 반드시 함께 나열해야 한다.
const noParentRelativeImport = {
  group: ["../*"],
  message: "상위 디렉토리 상대경로(../) 사용을 금지합니다. 절대경로(@/)를 사용하세요. (같은 폴더 ./는 허용)",
};

// 계약 리터럴 정책: 여러 레이어가 같은 값을 읽어야만 동작하는 값은 정본 상수에서만 선언한다.
// 리터럴로 복제되면 타입 검사도 lint도 잡지 못하고 런타임에서 조용히 어긋난다
// (쿠키명이 한 곳만 어긋나면 프록시는 인증으로 보는데 요청에 토큰이 안 실려 리다이렉트 루프가 난다).
// no-restricted-syntax도 flat config에서 통째로 대체되므로, 이 규칙을 재정의하는
// 모든 오버라이드에 `...noContractLiterals`를 함께 나열해야 한다.
const noContractLiterals = [
  {
    selector: "Literal[value=/^web(AccessToken|RefreshToken|UserInfo)$/]",
    message:
      "인증 쿠키 이름을 하드코딩하지 마세요. AUTH_COOKIE_KEYS(@/shared/constants/auth.constant)가 정본입니다 — 프록시·axios·server-fetch·features/auth가 같은 값을 읽습니다.",
  },
  {
    selector: "Literal[value=/^\\/(login|signup)$/]",
    message:
      "인증 라우트를 하드코딩하지 마세요. ROUTES(@/shared/constants/routes.constant)가 정본입니다 — proxy의 PUBLIC_PATHS·robots·axios 리다이렉트가 같은 값을 읽습니다.",
  },
];

// src/mocks는 개발·테스트 전용 인프라다. 프로덕션 코드가 참조하면 msw가 클라이언트 번들에
// 딸려 들어간다. 목킹 배선은 app 레이어(Providers → MswProvider) 한 곳에만 둔다.
const noMocksImport = {
  group: ["@/mocks", "@/mocks/**"],
  message: "프로덕션 코드는 @/mocks를 import할 수 없습니다. 목킹 배선은 app 레이어에만 두고, 테스트는 예외입니다.",
};

const eslintConfig = [
  // 전역 무시 경로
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
  },

  // Next.js 정본 (react / react-hooks / @typescript-eslint / @next 플러그인 등록)
  ...coreWebVitals,
  ...typescript,

  // ♿ 접근성 — jsx-a11y recommended 규칙 전체 (next 기본은 일부 규칙만 포함).
  // 플러그인 자체는 eslint-config-next가 이미 등록하므로 rules만 얹는다(재등록 시 ConfigError).
  { files: ["src/**/*.{jsx,tsx}"], rules: jsxA11y.flatConfigs.recommended.rules },

  // 커스텀 플러그인 + 전역 규칙
  {
    plugins: {
      "simple-import-sort": simpleImportSort,
      unicorn,
    },
    rules: {
      // 🎨 React
      "react/react-in-jsx-scope": "off",
      "react/prop-types": "off",
      "react/display-name": "off",
      "react/jsx-uses-react": "off",
      "react/jsx-uses-vars": "error",
      "react/jsx-handler-names": [
        "error",
        {
          eventHandlerPrefix: "handle",
          eventHandlerPropPrefix: "on",
          checkLocalVariables: false,
          checkInlineFunction: false,
        },
      ],

      // 📝 TypeScript
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/explicit-module-boundary-types": "off",
      "@typescript-eslint/ban-ts-comment": "warn",

      // 🏗️ 함수 선언 패턴
      "prefer-arrow-callback": ["warn", { allowNamedFunctions: true, allowUnboundThis: false }],
      "func-style": ["off"],

      // 🏗️ 네이밍 규칙
      "@typescript-eslint/naming-convention": [
        "error",
        { selector: "variable", format: ["camelCase", "PascalCase", "UPPER_CASE"], leadingUnderscore: "allow" },
        { selector: "function", format: ["camelCase", "PascalCase"] },
        { selector: "typeLike", format: ["PascalCase"] },
        { selector: "typeAlias", filter: { regex: "Props$", match: true }, format: ["PascalCase"] },
        { selector: "class", format: ["PascalCase"] },
      ],

      // 타입 전용 import는 인라인 `type` 수식자로 통일한다 (lint:fix로 자동 교정).
      // no-duplicate-imports가 type/값 import 분리를 허용하지 않으므로 정책을 한쪽으로 고정한다.
      // 기존 코드 정리 전이라 warn — 정리 후 error로 올릴 것.
      // (svg.d.ts 등 .d.ts의 `import()` 타입 표기는 대안이 없어 허용)
      "@typescript-eslint/consistent-type-imports": [
        "warn",
        { prefer: "type-imports", fixStyle: "inline-type-imports", disallowTypeAnnotations: false },
      ],

      // 🔧 일반 ES6
      "no-duplicate-imports": ["error", { allowSeparateTypeImports: false }],
      "no-console": ["warn", { allow: ["warn", "error", "info"] }],
      "prefer-const": "error",
      "no-var": "error",
      "no-unused-vars": "off",

      // 📏 코드 품질
      "prefer-template": "error",
      "object-shorthand": "error",
      "no-useless-concat": "error",

      // 🏗️ 절대경로 사용 규칙
      "no-restricted-imports": ["error", { patterns: [noParentRelativeImport] }],

      // 🏗️ Import 순서 (docs/06-code-style/Import-순서.md 그룹 순서와 일치)
      "simple-import-sort/imports": [
        "error",
        {
          groups: [
            ["^react$", "^react/", "^react-dom$", "^react-dom/", "^next$", "^next/"],
            ["^@?\\w"],
            ["^@/shared"],
            ["^@/entities"],
            ["^@/features"],
            ["^@/layouts"],
            ["^@/app"],
            ["^@/assets"],
            ["^\\."],
          ],
        },
      ],
      "simple-import-sort/exports": "error",

      // 🚫 기타
      "@typescript-eslint/no-empty-function": "warn",
      "react-hooks/exhaustive-deps": "error",
      "@typescript-eslint/no-inferrable-types": "warn",

      // ⚛️ React 19 / React Compiler 대응 신규 규칙 — 점진 적용을 위해 warn으로 완화.
      // (ref 접근·effect 내 setState 등 기존 정상 패턴을 강하게 막으므로, 신규 코드에서만 참고)
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/refs": "warn",
    },
  },

  // 📁 컴포넌트 파일 (App Router) — 화살표 함수 컴포넌트 강제
  {
    files: [
      "src/app/**/*.tsx",
      "src/**/ui/**/*.tsx",
      "src/**/components/**/*.tsx",
      "src/layouts/**/*.tsx",
      "src/{features,entities}/**/*.tsx",
    ],
    ignores: ["src/app/**/layout.tsx", "src/app/**/page.tsx", "src/app/providers/Providers.tsx"],
    rules: {
      "prefer-arrow-callback": ["error", { allowNamedFunctions: false, allowUnboundThis: false }],
      "func-style": ["error", "expression", { allowArrowFunctions: true }],
      "react/function-component-definition": [
        "error",
        { namedComponents: "arrow-function", unnamedComponents: "arrow-function" },
      ],
    },
  },

  // 📁 계약 리터럴 금지 (베이스) — 아래 오버라이드에 걸리지 않는 파일까지 덮는다.
  //    proxy.ts·robots.ts·sitemap.ts·mocks 등이 여기에 해당한다.
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: { "no-restricted-syntax": ["error", ...noContractLiterals] },
  },

  // 📁 Next.js 특수 파일 예외 (layout/page는 function 키워드 + metadata export 허용)
  //    flat config는 같은 파일에 매칭되는 같은 규칙 키를 뒤 블록이 통째로 덮어쓴다 —
  //    이 예외가 살아남으려면 뒤의 default-only 블록 files에서 layout/page를 빼야 한다.
  {
    files: ["src/app/**/layout.tsx", "src/app/**/page.tsx"],
    rules: {
      "react/function-component-definition": "off",
      // export 형태 규칙만 해제한다 — 계약 리터럴 금지는 유지.
      "no-restricted-syntax": ["error", ...noContractLiterals],
    },
  },

  // 📁 Providers 예외 (named export 허용)
  {
    files: ["src/app/providers/Providers.tsx"],
    // named export만 허용하고 계약 리터럴 금지는 유지한다.
    rules: { "no-restricted-syntax": ["error", ...noContractLiterals] },
  },

  // 📁 컴포넌트는 default export만 허용 (layout.tsx·page.tsx는 metadata named export가 필요해 제외)
  {
    files: [
      "src/**/ui/**/*.tsx",
      "src/**/components/**/*.tsx",
      "src/layouts/**/*.tsx",
      "src/{features,entities}/**/*.tsx",
    ],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "ExportNamedDeclaration[declaration!=null]",
          message: "컴포넌트 파일은 default export만 사용해야 합니다. named export는 index.ts에서 re-export하세요.",
        },
        ...noContractLiterals,
      ],
    },
  },

  // 📁 유틸/API/훅/스토어/스키마/상수/설정/타입 + 슬라이스 flat 파일은 named export만 허용
  {
    files: [
      "src/**/lib/**/*.ts",
      "src/**/api/**/*.ts",
      "src/**/hooks/**/*.ts",
      "src/**/{utils,stores,schemas,constants,config,types}/**/*.ts",
      "src/{entities,features}/**/*.{api,query,mutation,type,constant,schema,store,util}.ts",
      "src/{entities,features}/**/use-*.ts",
    ],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "ExportDefaultDeclaration",
          message: "유틸/API/훅/타입 파일은 named export만 사용해야 합니다. default export는 사용하지 마세요.",
        },
        ...noContractLiterals,
      ],
    },
  },

  // 📁 레이어 의존성: shared (app → layouts → features → entities → shared)
  {
    files: ["src/shared/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/entities/**", "@/features/**", "@/layouts/**", "@/app/**"],
              message: "shared 레이어는 다른 레이어를 import할 수 없습니다.",
            },
            noMocksImport,
            noParentRelativeImport,
          ],
        },
      ],
    },
  },

  // 📁 레이어 의존성: entities
  {
    files: ["src/entities/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/features/**", "@/layouts/**", "@/app/**"],
              message: "entities 레이어는 features, layouts, app을 import할 수 없습니다.",
            },
            noMocksImport,
            {
              group: ["@/entities/*/**"],
              message:
                "다른 entities 슬라이스의 내부 파일은 import할 수 없습니다. 배럴(@/entities/<슬라이스>)만 사용하세요.",
            },
            noParentRelativeImport,
          ],
        },
      ],
    },
  },

  // 📁 레이어 의존성: features
  {
    files: ["src/features/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/layouts/**", "@/app/**"],
              message: "features 레이어는 layouts, app을 import할 수 없습니다.",
            },
            noMocksImport,
            {
              group: ["@/features/*/**"],
              message:
                "다른 features 슬라이스의 내부 파일은 import할 수 없습니다. 배럴(@/features/<슬라이스>)만 사용하세요.",
            },
            noParentRelativeImport,
          ],
        },
      ],
    },
  },

  // 📁 레이어 의존성: layouts
  {
    files: ["src/layouts/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/app/**"], message: "layouts 레이어는 app을 import할 수 없습니다." },
            noMocksImport,
            noParentRelativeImport,
          ],
        },
      ],
    },
  },

  // 📁 파일명: 컴포넌트 PascalCase
  {
    files: [
      "src/app/**/page.tsx",
      "src/app/**/layout.tsx",
      "src/**/ui/**/*.tsx",
      "src/**/components/**/*.tsx",
      "src/layouts/**/*.tsx",
      "src/{features,entities}/**/*.tsx",
    ],
    rules: {
      "unicorn/filename-case": [
        "error",
        {
          case: "pascalCase",
          ignore: ["^page\\.tsx$", "^layout\\.tsx$", "^loading\\.tsx$", "^error\\.tsx$", "^not-found\\.tsx$"],
        },
      ],
    },
  },

  // 📁 파일명: 훅 kebab-case
  {
    files: ["src/**/hooks/**/*.ts", "src/**/hooks/**/*.tsx"],
    rules: {
      "unicorn/filename-case": ["error", { case: "kebabCase", ignore: ["^index\\.tsx?$"] }],
    },
  },

  // 📁 파일명: API/유틸/스토어/스키마/상수/설정/타입 + 슬라이스 flat 파일 kebab-case
  {
    files: [
      "src/**/api/**/*.ts",
      "src/**/lib/**/*.ts",
      "src/**/{utils,stores,schemas,constants,config,types}/**/*.ts",
      "src/{entities,features}/**/*.{api,query,mutation,type,constant,schema,store,util}.ts",
      "src/{entities,features}/**/use-*.ts",
    ],
    rules: {
      "unicorn/filename-case": ["error", { case: "kebabCase", ignore: ["^index\\.ts$"] }],
    },
  },
  // 📁 계약 상수의 정본 — 여기서만 리터럴을 선언한다.
  //    (export 형태 규칙은 constants/ 블록이 이미 적용하므로 그 셀렉터만 남긴다)
  {
    files: ["src/shared/constants/auth.constant.ts", "src/shared/constants/routes.constant.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "ExportDefaultDeclaration",
          message: "유틸/API/훅/타입 파일은 named export만 사용해야 합니다. default export는 사용하지 마세요.",
        },
      ],
    },
  },

  // 🧪 테스트 파일 — 반드시 배열 마지막에 둔다.
  // flat config는 뒤에 오는 설정이 같은 규칙을 통째로 덮으므로, 위의 파일명·export 형태 규칙을
  // 여기서 해제하려면 그 블록들보다 뒤에 있어야 한다.
  {
    files: ["**/*.test.{ts,tsx}", "**/*.spec.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-non-null-assertion": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "no-console": "off",
      "react/display-name": "off",
      "prefer-arrow-callback": "off",
      // 테스트 파일명은 `<대상>.test.ts` 형태로 대상 파일명을 따라간다.
      // 그대로 두면 대상 폴더의 파일명 규칙(PascalCase/kebab-case)에 걸린다.
      "unicorn/filename-case": "off",
      // 테스트는 export 형태 규칙(컴포넌트 default / 유틸 named)의 대상이 아니다.
      "no-restricted-syntax": "off",
      "react/function-component-definition": "off",
      "func-style": "off",
      // 테스트는 레이어 밖에서 대상을 검증하므로 목킹 인프라(@/mocks)와 상위 레이어를 참조할 수 있다.
      // 상대경로 정책만 유지한다.
      "no-restricted-imports": ["error", { patterns: [noParentRelativeImport] }],
    },
  },
];

export default eslintConfig;
