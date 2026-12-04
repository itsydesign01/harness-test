/**
 * validate-docs 검사 A~H 회귀 테스트
 *
 * 검사 G의 파서는 한 번 `startsWith("```")`로만 펜스를 판별해 **들여쓴 코드펜스를
 * 통째로 놓친** 적이 있다. 저장소에서 가장 많이 복사되는 CLAUDE.md·README.md가 들여쓴
 * 펜스를 쓰므로, 그 사각지대는 "검사가 없는 것보다 나쁜 거짓 안심"이 된다.
 *
 * 검사기가 조용히 약해지면 어떤 게이트도 그것을 잡지 못하므로 여기서 못을 박는다 —
 * 같은 이유로 G뿐 아니라 A~F의 정규식·파싱 경계(허용 창, lookbehind, 화이트리스트,
 * 표 파싱)도 전부 격리 테스트로 고정한다.
 */
import { describe, expect, it } from "vitest";

import { __testing } from "../validate-docs.mjs";

const { runContractLiterals } = __testing;

describe("validate-docs 검사 A — styles.css layer(itandsy)", () => {
  const { runStylesCssLayer } = __testing;

  it("layer(itandsy) 없는 styles.css import를 잡는다", () => {
    const found = runStylesCssLayer(
      ["```css", '@import "tailwindcss";', '@import "@itandsy/design-system/styles.css";', "```"].join("\n")
    );
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("layer(itandsy)");
  });

  it("layer(itandsy) 표기는 통과시킨다", () => {
    const found = runStylesCssLayer('@import "@itandsy/design-system/styles.css" layer(itandsy);');
    expect(found).toHaveLength(0);
  });

  it("들여쓴 코드펜스 안이라도 잡는다 — 줄 단위 검사라 펜스 들여쓰기와 무관", () => {
    const found = runStylesCssLayer(
      ["- 진입점:", "", "  ```css", '  @import "@itandsy/design-system/styles.css";', "  ```"].join("\n")
    );
    expect(found).toHaveLength(1);
  });

  it("앞뒤 3줄 안의 ❌ 안티 예제 표식은 허용한다", () => {
    const found = runStylesCssLayer(
      ["/* ❌ 이렇게 하지 마세요 — 레이어 격리가 사라진다 */", '@import "@itandsy/design-system/styles.css";'].join(
        "\n"
      )
    );
    expect(found).toHaveLength(0);
  });

  it("❌가 4줄 이상 떨어져 있으면 허용하지 않는다 — 허용 창은 앞뒤 3줄", () => {
    const found = runStylesCssLayer(
      ["❌ 멀리 있는 표식", "", "", "", '@import "@itandsy/design-system/styles.css";'].join("\n")
    );
    expect(found).toHaveLength(1);
  });
});

describe("validate-docs 검사 B — 폐기 구조 서술", () => {
  const { runDeprecatedStructure } = __testing;

  it("entities가 빠진 4계층 서술을 잡는다", () => {
    const found = runDeprecatedStructure("레이어 의존성은 app → layouts → features → shared 단방향이다.");
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("entities");
  });

  it("정본 5계층 서술은 통과시킨다 — 부분 문자열로 오탐하지 않는다", () => {
    const found = runDeprecatedStructure("레이어 의존성은 app → layouts → features → entities → shared 단방향이다.");
    expect(found).toHaveLength(0);
  });

  it("entities 세그먼트 딥임포트 경로를 잡는다", () => {
    const found = runDeprecatedStructure(
      ["```ts", 'import { UserCard } from "@/entities/user/components/UserCard";', "```"].join("\n")
    );
    expect(found).toHaveLength(1);
  });

  it("하이픈 슬라이스명의 features 딥임포트도 잡는다 — 물결 펜스 안이라도 줄 단위로 검사한다", () => {
    const found = runDeprecatedStructure(
      ["~~~ts", 'import { LoginForm } from "@/features/auth-form/components/LoginForm";', "~~~"].join("\n")
    );
    expect(found).toHaveLength(1);
  });

  it("shared 아래 유사 경로는 잡지 않는다", () => {
    const found = runDeprecatedStructure('import { Button } from "@/shared/ui/components";');
    expect(found).toHaveLength(0);
  });

  it("슬라이스 배럴 import는 통과시킨다", () => {
    const found = runDeprecatedStructure('import { userQueries } from "@/entities/user";');
    expect(found).toHaveLength(0);
  });
});

describe("validate-docs 검사 C — npm/npx 표기", () => {
  const { runNpmUsage } = __testing;

  it("`npm run ` 표기를 잡는다", () => {
    const found = runNpmUsage("검증은 npm run lint 로 실행한다.");
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("pnpm");
  });

  it("줄 시작의 `npx `도 잡는다", () => {
    const found = runNpmUsage(["```bash", "npx eslint .", "```"].join("\n"));
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("pnpm exec");
  });

  it("들여쓴 코드펜스 안이라도 잡는다", () => {
    const found = runNpmUsage(["- 실행:", "", "  ```bash", "  npm run build", "  ```"].join("\n"));
    expect(found).toHaveLength(1);
  });

  it("`pnpm run `은 잡지 않는다 — lookbehind 경계", () => {
    expect(runNpmUsage("pnpm run build 로 빌드한다.")).toHaveLength(0);
  });

  it("URL·경로 세그먼트 속 npx는 잡지 않는다", () => {
    expect(runNpmUsage("자세한 내용은 https://docs.npmjs.com/cli/npx 문서를 참고.")).toHaveLength(0);
  });
});

describe("validate-docs 검사 D — Definition of Done 공통 섹션 3중 대조", () => {
  const { runDodParity } = __testing;

  const dodDoc = (prelude, commonLines, rest = []) =>
    [prelude, "", "### 공통 (design·logic·connect-api 3단계 동일)", "", ...commonLines, "", ...rest].join("\n");

  const COMMON = ["1. `pnpm type-check` 종료 코드 0", "2. 변경 파일 eslint 에러 0건"];

  it("세 문서의 공통 섹션이 문자 단위로 같으면 통과시킨다 — 섹션 밖 내용은 달라도 된다", () => {
    const found = runDodParity([
      dodDoc("# design", COMMON, ["### design 단계 고유", "", "11. 화면 구성 요소 전부 반영"]),
      dodDoc("# logic", COMMON, ["### logic 단계 고유", "", "11. 이벤트 핸들러 동작"]),
      dodDoc("# connect-api", COMMON),
    ]);
    expect(found).toHaveLength(0);
  });

  it("한 문서의 공통 섹션이 한 글자라도 다르면 잡는다", () => {
    const found = runDodParity([
      dodDoc("# design", COMMON),
      dodDoc("# logic", ["1. `pnpm type-check` 종료 코드 0", "2. 변경 파일 eslint 에러 1건"]),
      dodDoc("# connect-api", COMMON),
    ]);
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("문자 단위로 다름");
  });

  it("항목 수가 모자라도 잡는다 — 짧은 사본이 조용히 통과하지 않는다", () => {
    const found = runDodParity([
      dodDoc("# design", COMMON),
      dodDoc("# logic", COMMON.slice(0, 1)),
      dodDoc("# connect-api", COMMON),
    ]);
    expect(found).toHaveLength(1);
  });

  it("줄 끝 공백 차이만 있으면 통과시킨다 — 에디터·포매터 노이즈", () => {
    const found = runDodParity([
      dodDoc("# design", COMMON),
      dodDoc(
        "# logic",
        COMMON.map((l) => `${l}  `)
      ),
      dodDoc("# connect-api", COMMON),
    ]);
    expect(found).toHaveLength(0);
  });

  it("다음 헤딩 이후의 차이는 대조하지 않는다 — 섹션 경계는 ##·### 헤딩", () => {
    const found = runDodParity([
      dodDoc("# design", COMMON, ["### design 단계 고유", "", "11. design만의 항목"]),
      dodDoc("# logic", COMMON, ["### logic 단계 고유", "", "11. logic만의 전혀 다른 항목"]),
      dodDoc("# connect-api", COMMON, ["## 절차", "", "완전히 다른 본문"]),
    ]);
    expect(found).toHaveLength(0);
  });

  it('"### 공통" 섹션이 없는 문서를 잡는다', () => {
    const found = runDodParity([dodDoc("# design", COMMON), "# logic\n\n섹션 없음", dodDoc("# connect-api", COMMON)]);
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("섹션 없음");
  });

  it("기준 문서(design)가 없으면 파일 없음으로 잡는다", () => {
    const found = runDodParity([null, dodDoc("# logic", COMMON), dodDoc("# connect-api", COMMON)]);
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("파일 없음");
  });
});

describe("validate-docs 검사 E — 글로벌 하네스 경로 오염", () => {
  const { runGlobalHarnessPaths } = __testing;

  it("화이트리스트 밖 세그먼트를 잡는다 — templates→optional 일괄 치환 오염 사고 재현", () => {
    const found = runGlobalHarnessPaths("| 하네스 사본 | `~/.claude/optional/workflows/` 와 shasum 대조 |");
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("optional");
  });

  it("알려진 디렉토리 세그먼트는 통과시킨다", () => {
    const found = runGlobalHarnessPaths("원본은 ~/.claude/templates/workflows/build-feature.js 에 있다.");
    expect(found).toHaveLength(0);
  });

  it("파일 세그먼트(settings.json·loop.md)도 통과시킨다", () => {
    const found = runGlobalHarnessPaths("~/.claude/settings.json 과 ~/.claude/loop.md 를 대조한다.");
    expect(found).toHaveLength(0);
  });

  it("한 줄의 여러 경로 중 오염된 것만 잡는다", () => {
    const found = runGlobalHarnessPaths("~/.claude/hooks/stop-gate.js 와 ~/.claude/renamed/stop-gate.js 를 비교.");
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("renamed");
  });
});

describe("validate-docs 검사 F — README ↔ package.json 대조", () => {
  const { runReadmePackageParity } = __testing;

  const pkg = {
    dependencies: { next: "16.3.1" },
    devDependencies: { typescript: "^5.9.3" },
    scripts: { dev: "next dev", build: "next build", "type-check:optional": "tsc -p optional", prepare: "husky" },
  };

  const readme = ({ stackRows, scriptRows }) =>
    [
      "# 프로젝트",
      "",
      "## 기술 스택",
      "",
      "| 카테고리 | 기술 | 패키지 |",
      "| --- | --- | --- |",
      ...stackRows,
      "",
      "## 스크립트",
      "",
      "| 명령어 | 설명 |",
      "| --- | --- |",
      ...scriptRows,
      "",
      "## Git Hooks",
    ].join("\n");

  const STACK_OK = [
    "| 프레임워크 | Next.js 16 (App Router) | `next` |",
    "| 번들러 | Turbopack (Next 16 기본) | - |",
    "| 언어 | TypeScript (Strict, v5) | `typescript` |",
  ];
  const SCRIPTS_OK = [
    "| `pnpm dev` | 개발 서버 실행 (`-H 0.0.0.0`) |",
    "| `pnpm build` | 프로덕션 빌드 |",
    "| `pnpm type-check:optional` | `optional/` 프로그램만 타입 체크 |",
  ];

  it("표와 실물이 일치하면 통과시킨다 — prepare 같은 라이프사이클 스크립트는 문서화 대상이 아니다", () => {
    const found = runReadmePackageParity(readme({ stackRows: STACK_OK, scriptRows: SCRIPTS_OK }), pkg);
    expect(found).toHaveLength(0);
  });

  it("버전 열이 다시 생기면 사본으로 잡는다 — package.json과 일치하더라도 위반", () => {
    const copied = [...STACK_OK];
    copied[0] = "| 프레임워크 | Next.js (App Router) | `next` | 16.3.1 |";
    const found = runReadmePackageParity(readme({ stackRows: copied, scriptRows: SCRIPTS_OK }), pkg);
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("버전 문자열");
  });

  it("범위 접두사가 붙은 버전이 다른 셀에 섞여 있어도 잡는다", () => {
    const inline = [...STACK_OK];
    inline[2] = "| 언어 | TypeScript ^5.9.3 | `typescript` |";
    const found = runReadmePackageParity(readme({ stackRows: inline, scriptRows: SCRIPTS_OK }), pkg);
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("^5.9.3");
  });

  it("산문의 메이저 언급(Next.js 16, v5)은 버전 사본으로 보지 않는다", () => {
    const found = runReadmePackageParity(readme({ stackRows: STACK_OK, scriptRows: SCRIPTS_OK }), pkg);
    expect(found).toHaveLength(0);
  });

  it("점 표기 날짜·IP 주소·두 자리 버전은 버전 사본으로 보지 않는다 — 무관한 산문으로 CI를 막지 않는다", () => {
    const prose = [
      "| 프레임워크 | Next.js 16 (2026.09.08부터 지원) | `next` |",
      "| 번들러 | Turbopack (192.168.1.10 대역만 허용, -H 0.0.0.0) | - |",
      "| 언어 | TypeScript 5.9 (Strict) | `typescript` |",
    ];
    const found = runReadmePackageParity(readme({ stackRows: prose, scriptRows: SCRIPTS_OK }), pkg);
    expect(found).toHaveLength(0);
  });

  it("프리릴리스 태그가 붙은 버전도 사본으로 잡는다", () => {
    const pre = [...STACK_OK];
    pre[0] = "| 프레임워크 | Next.js (App Router) | `next` | 16.4.0-canary.3 |";
    const found = runReadmePackageParity(readme({ stackRows: pre, scriptRows: SCRIPTS_OK }), pkg);
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("16.4.0-canary.3");
  });

  it("표의 패키지가 의존성에 없으면 잡는다", () => {
    const found = runReadmePackageParity(
      readme({ stackRows: [...STACK_OK, "| HTTP | axios | `axios` |"], scriptRows: SCRIPTS_OK }),
      pkg
    );
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("axios");
  });

  it("패키지 행을 하나도 찾지 못하면 표 형식 변경으로 의심한다", () => {
    const found = runReadmePackageParity(
      readme({ stackRows: ["| 번들러 | Turbopack | - |"], scriptRows: SCRIPTS_OK }),
      pkg
    );
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("표 형식");
  });

  it("스크립트 표에만 있는 명령을 잡는다", () => {
    const found = runReadmePackageParity(
      readme({ stackRows: STACK_OK, scriptRows: [...SCRIPTS_OK, "| `pnpm deploy` | 배포 |"] }),
      pkg
    );
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("deploy");
  });

  it("package.json에만 있는 스크립트를 잡는다 — 양방향 대조", () => {
    const found = runReadmePackageParity(readme({ stackRows: STACK_OK, scriptRows: SCRIPTS_OK.slice(0, 2) }), pkg);
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("type-check:optional");
  });
});

describe("validate-docs 검사 F-3 — 전 문서의 의존성 버전 사본", () => {
  const { runDependencyVersionCopies } = __testing;
  const DEPS = ["axios", "react", "react-dom", "@itandsy/design-system", "@types/react"];

  it("설치 예제의 JSON 의존성 줄을 잡는다", () => {
    const found = runDependencyVersionCopies('  "@itandsy/design-system": "^0.3.1",', DEPS);
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("@itandsy/design-system");
    expect(found[0]).toContain("JSON 의존성 줄");
  });

  it("산문의 괄호 버전 표기를 잡는다 — 굵게 표시가 붙어 있어도", () => {
    const found = runDependencyVersionCopies("HTTP 클라이언트는 **axios**(^1.19.0)입니다.", DEPS);
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("axios");
  });

  it("설치 명령의 pkg@버전을 잡는다 — 접두 이름(react)이 아니라 실제 이름(react-dom)으로 보고한다", () => {
    const found = runDependencyVersionCopies("pnpm add react-dom@19.2.8", DEPS);
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("`react-dom`");
  });

  it("의존성이 아닌 패키지의 버전은 잡지 않는다", () => {
    const found = runDependencyVersionCopies('"lodash": "^4.17.21" / pnpm add sonner@2.0.0', DEPS);
    expect(found).toHaveLength(0);
  });

  it("릴리스 동작을 서술하는 산문·변경 이력은 잡지 않는다 — 의존성명 바로 옆의 세 형태만 본다", () => {
    const found = runDependencyVersionCopies(
      [
        "DS 0.3.1은 표준 disabled도 호환 alias로 수용한다",
        "next 16.3.1→16.3.4로 올리는 PR",
        "React 19 / axios v1",
      ].join("\n"),
      DEPS
    );
    expect(found).toHaveLength(0);
  });

  it("❌ 반례로 표시한 줄은 통과시킨다", () => {
    const found = runDependencyVersionCopies('// ❌ 문서에 버전을 복사하지 말 것: "axios": "^1.19.0"', DEPS);
    expect(found).toHaveLength(0);
  });

  it("의존성 목록이 비어 있으면 아무것도 잡지 않는다", () => {
    expect(runDependencyVersionCopies('"axios": "^1.19.0"', [])).toHaveLength(0);
  });
});

describe("validate-docs 검사 G — 계약 리터럴", () => {
  describe("코드펜스 안의 위반을 잡는다", () => {
    it("열 0 백틱 펜스", () => {
      const found = runContractLiterals(["```ts", 'const a = getCookie("webAccessToken");', "```"].join("\n"));
      expect(found).toHaveLength(1);
      expect(found[0]).toContain("webAccessToken");
    });

    it("들여쓴 펜스 (목록 항목 아래 2칸)", () => {
      const found = runContractLiterals(
        ["- 항목:", "", "  ```ts", '  const a = getCookie("webUserInfo");', "  ```"].join("\n")
      );
      expect(found).toHaveLength(1);
    });

    it("들여쓴 펜스 (CommonMark 한계인 3칸)", () => {
      const found = runContractLiterals(["   ```ts", '   router.push("/signup");', "   ```"].join("\n"));
      expect(found).toHaveLength(1);
    });

    it("물결 펜스", () => {
      const found = runContractLiterals(["~~~ts", 'const a = getCookie("webRefreshToken");', "~~~"].join("\n"));
      expect(found).toHaveLength(1);
    });

    it("4-백틱 펜스 안의 3-백틱은 블록을 닫지 못한다", () => {
      const found = runContractLiterals(
        ["````md", "```ts", 'const a = getCookie("webAccessToken");', "```", "````"].join("\n")
      );
      expect(found).toHaveLength(1);
    });
  });

  describe("정당한 사용은 통과시킨다", () => {
    it("산문의 쿠키명 언급 — 실제 값을 서술하는 문장", () => {
      expect(runContractLiterals("`webAccessToken` 쿠키가 없으면 `/login`으로 보냅니다.")).toHaveLength(0);
    });

    it("정본을 정의하는 줄", () => {
      const found = runContractLiterals(
        ["```ts", 'export const AUTH_COOKIE_KEYS = { ACCESS_TOKEN: "webAccessToken" };', "```"].join("\n")
      );
      expect(found).toHaveLength(0);
    });

    it("❌로 표시한 안티패턴 예제", () => {
      const found = runContractLiterals(
        ["```ts", "// ❌ 이렇게 하지 마세요", 'const bad = getCookie("webRefreshToken");', "```"].join("\n")
      );
      expect(found).toHaveLength(0);
    });

    it("인증 라우트를 접두사로 갖는 다른 경로 — 과잉 차단하지 않는다", () => {
      const found = runContractLiterals(
        ["```ts", 'router.push("/login-history");', 'router.push("/signup-complete");', "```"].join("\n")
      );
      expect(found).toHaveLength(0);
    });

    it("마크다운 인라인 코드 스팬의 경로 언급 — 산문 절차 설명", () => {
      // PR 템플릿의 "1. `/login` 페이지 접속" 같은 줄까지 잡으면 검사가 소음이 된다
      expect(runContractLiterals(["```md", "1. `/login` 페이지 접속", "```"].join("\n"))).toHaveLength(0);
    });
  });

  describe("라우트 뒤에 쿼리·세그먼트가 붙은 변종도 잡는다", () => {
    it("쿼리 문자열", () => {
      const found = runContractLiterals(["```ts", 'redirect("/login?error=no_token");', "```"].join("\n"));
      expect(found).toHaveLength(1);
    });

    it("하위 세그먼트", () => {
      const found = runContractLiterals(["```ts", 'router.push("/signup/step-2");', "```"].join("\n"));
      expect(found).toHaveLength(1);
    });
  });
});

describe("validate-docs 검사 H — 서버 페칭 정본 우회", () => {
  const { runServerFetchBypass } = __testing;

  it("같은 코드펜스에서 getCookieServer + fetch를 조립하면 잡는다", () => {
    const found = runServerFetchBypass(
      [
        "```tsx",
        "const accessToken = await getCookieServer(AUTH_COOKIE_KEYS.ACCESS_TOKEN);",
        "const response = await fetch(`${API_BASE_URL}/posts`, {",
        "  headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,",
        "});",
        "```",
      ].join("\n")
    );
    expect(found).toHaveLength(1);
    expect(found[0]).toContain("serverFetch");
  });

  it("❌ 반례로 표시한 블록은 통과시킨다", () => {
    const found = runServerFetchBypass(
      [
        "```tsx",
        "// ❌ 이렇게 하지 마세요",
        "const accessToken = await getCookieServer(AUTH_COOKIE_KEYS.ACCESS_TOKEN);",
        'await fetch("/posts", { headers: { Authorization: `Bearer ${accessToken}` } });',
        "```",
      ].join("\n")
    );
    expect(found).toHaveLength(0);
  });

  it("쿠키 조회만 있고 fetch가 없으면 통과시킨다 — 유저 정보 읽기 등 정당한 용도", () => {
    const found = runServerFetchBypass(["```tsx", "const user = await getUserInfoCookieServer();", "```"].join("\n"));
    expect(found).toHaveLength(0);
  });

  it("serverFetch를 쓰는 예제는 통과시킨다", () => {
    const found = runServerFetchBypass(
      ["```tsx", 'const post = await serverFetch<Post>("/posts/1", { cache: "no-store" });', "```"].join("\n")
    );
    expect(found).toHaveLength(0);
  });

  it("서로 다른 펜스에 나뉘어 있으면 잡지 않는다 — 블록 단위로 판정한다", () => {
    const found = runServerFetchBypass(
      [
        "```tsx",
        "const accessToken = await getCookieServer(AUTH_COOKIE_KEYS.ACCESS_TOKEN);",
        "```",
        "",
        "```tsx",
        'await fetch("/posts");',
        "```",
      ].join("\n")
    );
    expect(found).toHaveLength(0);
  });
});
