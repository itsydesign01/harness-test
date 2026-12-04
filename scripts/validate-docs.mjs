#!/usr/bin/env node
/**
 * validate-docs — 문서가 실물(코드·규약)과 어긋난 채 남는 드리프트를 기계로 검출한다.
 *
 * 검사 항목:
 *   A. 모든 .md에서 `@itandsy/design-system/styles.css` import 표기가 `layer(itandsy)`
 *      없이 등장하면 위반. 단 앞뒤 3줄 내에 `❌`가 있으면 의도적 안티 예제로 허용.
 *   B. docs/·.claude/ 의 .md에서 폐기된 구조 서술 검출:
 *      - `app → layouts → features → shared` (entities가 빠진 4계층)
 *      - `@/(entities|features)/<slice>/components` 세그먼트 딥임포트 경로
 *   C. .claude/commands·.claude/agents 의 .md에서 `npm run `·`npx ` 표기 검출
 *      (이 저장소는 pnpm 고정 — `pnpm run`은 매칭하지 않는다)
 *   D. design.md·logic.md·connect-api.md의 "Definition of Done — 공통" 섹션
 *      3중 복제가 문자 단위로 동일한지 대조 (기준: design.md)
 *   E. 모든 .md에서 글로벌 하네스 경로 `~/.claude/<세그먼트>`가 화이트리스트 밖이면 위반.
 *      저장소 경로를 일괄 치환할 때 같은 문자열을 가진 글로벌 경로가 함께 오염되는 사고를 잡는다.
 *   F. README.md ↔ package.json 대조:
 *      - "기술 스택" 표의 `패키지` 열(백틱 패키지명)이 의존성에 실재하는지
 *      - "기술 스택" 표에 버전 문자열(semver 삼중)이 없는지 — README는 버전을 복사하지 않는다
 *      - "스크립트" 표가 package.json scripts를 빠짐없이/실재하는 것만 담고 있는지
 *      - 모든 .md에서 의존성명 바로 옆의 버전 문자열 사본(JSON 의존성 줄·괄호 버전·`pkg@버전`) 검출
 *   G. 모든 .md의 코드펜스 **안**에서 계약 리터럴(인증 쿠키명·`/login`·`/signup`) 검출.
 *      eslint.config.mjs의 noContractLiterals가 src/에서 막는 패턴을 문서가 정답으로
 *      시연하면 예제를 복사한 사람이 즉시 lint error를 맞으므로, 규칙과 교재를 함께 묶는다.
 *      산문·정본 정의 줄·❌ 안티패턴 예제는 제외.
 *
 * 위반은 `파일:라인 — 사유` 형식으로 출력하고 exit 1. 의존성 없음(Node 내장만 사용).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKIP_DIRS = new Set(["node_modules", ".git", ".next", "dist", "build", "coverage", ".turbo"]);

/** ROOT 아래의 .md 파일 절대경로를 재귀 수집한다 (SKIP_DIRS 제외). */
const collectMarkdownFiles = (dir, out = []) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) collectMarkdownFiles(path.join(dir, entry.name), out);
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
};

const violations = [];
const report = (file, line, reason) => {
  violations.push(`${path.relative(ROOT, file)}:${line} — ${reason}`);
};

const readLines = (file) => fs.readFileSync(file, "utf8").split("\n");

// ── A. styles.css import의 layer(itandsy) 누락 ──────────────────────────────
const checkStylesCssLayer = (file, lines) => {
  lines.forEach((line, i) => {
    if (!line.includes("@itandsy/design-system/styles.css")) return;
    if (line.includes("layer(itandsy)")) return;
    const nearby = lines.slice(Math.max(0, i - 3), i + 4);
    if (nearby.some((l) => l.includes("❌"))) return; // 의도적 안티 예제
    report(file, i + 1, "styles.css import가 layer(itandsy) 없이 표기됨 (앞뒤 3줄에 ❌ 안티 예제 표식 없음)");
  });
};

// ── B. 폐기된 구조 서술 (docs/·.claude/ 한정) ───────────────────────────────
const FOUR_LAYER = "app → layouts → features → shared";
const DEEP_IMPORT_RE = /@\/(entities|features)\/[a-z-]+\/components/;

const checkDeprecatedStructure = (file, lines) => {
  lines.forEach((line, i) => {
    if (line.includes(FOUR_LAYER)) {
      report(
        file,
        i + 1,
        "폐기된 4계층 구조 서술 (entities 누락) — 정본은 app → layouts → features → entities → shared"
      );
    }
    if (DEEP_IMPORT_RE.test(line)) {
      report(file, i + 1, "세그먼트 딥임포트 경로 표기 — 슬라이스는 flat, 배럴 경유로 import한다");
    }
  });
};

// ── C. npm/npx 표기 (.claude/commands·agents 한정) ──────────────────────────
// 앞이 단어문자·@·/·.·- 이면 매칭하지 않는다 → `pnpm run`·패키지명 등 오탐 방지
const NPM_RUN_RE = /(?<![\w@/.-])npm run /;
const NPX_RE = /(?<![\w@/.-])npx /;

const checkNpmUsage = (file, lines) => {
  lines.forEach((line, i) => {
    if (NPM_RUN_RE.test(line)) {
      report(file, i + 1, "`npm run ` 표기 — 이 저장소의 커맨드·에이전트는 pnpm 고정");
    }
    if (NPX_RE.test(line)) {
      report(file, i + 1, "`npx ` 표기 — 이 저장소의 커맨드·에이전트는 pnpm exec 고정");
    }
  });
};

// ── D. Definition of Done 공통 섹션 3중 복제 대조 ───────────────────────────
const DOD_FILES = ["design.md", "logic.md", "connect-api.md"].map((name) =>
  path.join(ROOT, ".claude", "commands", name)
);
const DOD_HEADING_RE = /^### 공통/;
const SECTION_END_RE = /^##{1,2} /; // 다음 ##·### 헤딩에서 섹션 종료

/** "### 공통" 헤딩부터 다음 헤딩 전까지를 {startLine, lines}로 추출한다. */
const extractCommonSection = (lines) => {
  const start = lines.findIndex((l) => DOD_HEADING_RE.test(l));
  if (start === -1) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (SECTION_END_RE.test(lines[i])) {
      end = i;
      break;
    }
  }
  // 줄 끝 공백만 무시 (에디터·포매터 노이즈) — 그 외는 문자 단위 대조
  return { startLine: start + 1, lines: lines.slice(start, end).map((l) => l.replace(/\s+$/, "")) };
};

const checkDodParity = (
  // entries 주입은 테스트 격리용 — 기본값이 실제 파일을 읽는 기존 실행 경로다
  entries = DOD_FILES.map((file) => ({ file, lines: fs.existsSync(file) ? readLines(file) : null }))
) => {
  const sections = entries.map(({ file, lines }) => {
    if (lines === null) {
      report(file, 1, "파일 없음 — Definition of Done 공통 섹션을 대조할 수 없음");
      return null;
    }
    const section = extractCommonSection(lines);
    if (!section) report(file, 1, '"### 공통" 섹션 없음 — Definition of Done 공통 섹션을 대조할 수 없음');
    return section;
  });

  const [base, ...rest] = sections;
  if (!base) return;
  rest.forEach((section, idx) => {
    if (!section) return;
    const { file } = entries[idx + 1];
    const max = Math.max(base.lines.length, section.lines.length);
    for (let i = 0; i < max; i++) {
      if (base.lines[i] !== section.lines[i]) {
        report(
          file,
          section.startLine + Math.min(i, section.lines.length - 1),
          `Definition of Done 공통 섹션이 design.md와 문자 단위로 다름 (design.md:${base.startLine + i} 기준 첫 불일치)`
        );
        break;
      }
    }
  });
};

// ── E. 글로벌 하네스 경로(~/.claude/…) 오염 ─────────────────────────────────
//
// 저장소 폴더를 일괄 치환(sed 등)할 때, 같은 이름의 세그먼트를 가진 글로벌 하네스 경로가
// 함께 바뀌어도 lint·type-check·기존 docs 검사는 전부 통과한다. 실제로 저장소의
// `templates/` → `optional/` 개명에서 `~/.claude/templates/workflows/`가 오염됐다.
// 글로벌 하네스가 쓰는 세그먼트는 정해져 있으므로 화이트리스트 밖이면 오염으로 본다.
const GLOBAL_CLAUDE_SEGMENTS = new Set([
  "CLAUDE.md",
  "agents",
  "commands",
  "hooks",
  "loop.md",
  "plugins",
  "projects",
  "settings.json",
  "skills",
  "templates",
  "workflows",
]);
const GLOBAL_CLAUDE_RE = /~\/\.claude\/([A-Za-z0-9_.-]+)/g;

const checkGlobalHarnessPaths = (file, lines) => {
  lines.forEach((line, i) => {
    for (const match of line.matchAll(GLOBAL_CLAUDE_RE)) {
      const segment = match[1];
      if (GLOBAL_CLAUDE_SEGMENTS.has(segment)) continue;
      report(
        file,
        i + 1,
        `글로벌 하네스 경로 ~/.claude/${segment} 는 알려진 세그먼트가 아님 — 일괄 치환 오염 의심 ` +
          `(허용: ${[...GLOBAL_CLAUDE_SEGMENTS].join(", ")})`
      );
    }
  });
};

// ── F. README ↔ package.json 대조 ───────────────────────────────────────────
//
// README의 기술 스택 표·스크립트 표는 package.json의 내용을 옮겨 둔 것이다.
// 사본은 원본이 바뀌어도 조용히 남는다 — 실제로 버전 7행이 어긋난 채 감사에서야 발견됐다.
// 표적을 "낡은 문자열"이 아니라 사본이 반드시 포함하는 불변 표식(백틱 패키지명·`pnpm <script>`)
// 으로 잡아야 문구가 다른 변종까지 전수 검출된다.
//
// 버전 문자열은 README에 두지 않는다. 처음에는 버전 열을 package.json과 문자 단위로 대조했는데,
// Dependabot이 package.json만 갱신하므로 버전이 바뀌는 모든 PR이 이 검사에서 떨어졌다 —
// next 보안 패치까지 막혔고, 진짜 깨진 PR과 문서만 어긋난 PR이 같은 빨간불로 보였다.
// 봇이 갱신하는 원본의 사본은 동기화 검사로 지킬 수 없으므로 사본 자체를 없애고,
// 버전 문자열이 표에 다시 들어오면 위반으로 잡는다.
const README = path.join(ROOT, "README.md");
const PKG = path.join(ROOT, "package.json");
// semver 삼중(선택적 범위 접두사)이 독립 토큰으로 든 셀. "Next.js 16"·"Tailwind (v4)" 같은 산문의
// 메이저 언급은 삼중이 아니라 매칭되지 않는다. 첫 그룹을 1~3자리로 제한해 점 표기 날짜(2026.09.08)를,
// 뒤에 공백·괄호·쉼표·끝만 허용해 IP 주소(192.168.1.10 — 네 번째 그룹이 이어짐)를 오탐하지 않는다.
const VERSION_CELL_RE = /(?:^|[\s(])[\^~>=<]*v?\d{1,3}\.\d+\.\d+(?:[-+][\w.]+)?(?=$|[\s),])/;

// F-3. README 표 밖에도 사본은 생긴다 — 설치 예제의 JSON 의존성 줄, `axios(^1.19.0)` 같은 괄호 표기,
// `pkg@1.2.3` 설치 명령. 세 형태 모두 "의존성명 + 바로 옆의 semver 삼중"이 불변 표식이다.
// 릴리스 동작을 서술하는 산문("DS 0.3.1은 …")이나 변경 이력("16.3.1→16.3.4")은 이 형태가 아니라 잡지 않는다.
const SEMVER_RANGE_SRC = "[\\^~>=<]*v?\\d+\\.\\d+\\.\\d+(?:[-+][\\w.]+)?";
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** package.json 의존성명 목록으로 세 형태의 정규식을 만든다 — 긴 이름을 앞에 둬 접두 충돌(react/react-dom)을 피한다 */
const buildDependencyCopyPatterns = (depNames) => {
  if (depNames.length === 0) return [];
  const names = [...depNames]
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp)
    .join("|");
  return [
    ["JSON 의존성 줄", new RegExp(`"(${names})"\\s*:\\s*"${SEMVER_RANGE_SRC}"`)],
    ["괄호 버전", new RegExp(`(?:^|[^\\w@/.-])(${names})\\**\\s*\\(\\s*${SEMVER_RANGE_SRC}\\s*\\)`)],
    ["설치 @버전", new RegExp(`(?:^|[^\\w@/.-])(${names})@${SEMVER_RANGE_SRC}`)],
  ];
};
const checkDependencyVersionCopies = (file, lines, patterns) => {
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (ANTI_PATTERN_RE.test(line)) continue; // ❌ 반례로 밝힌 줄은 의도된 시연
    for (const [shape, re] of patterns) {
      const match = re.exec(line);
      if (match) {
        report(
          file,
          i + 1,
          `의존성 \`${match[1]}\`의 버전 문자열 사본(${shape}) — 정본은 package.json, 문서는 링크로 가리킨다`
        );
        break;
      }
    }
  }
};

/** `## <제목>` 헤딩부터 다음 `## ` 전까지의 줄을 [{line, text}]로 뽑는다. */
const extractSection = (lines, heading) => {
  const start = lines.findIndex((l) => l.trim() === `## ${heading}`);
  if (start === -1) return null;
  const out = [];
  for (let i = start + 1; i < lines.length; i++) {
    if (lines[i].startsWith("## ")) break;
    out.push({ line: i + 1, text: lines[i] });
  }
  return out;
};

/** 표 한 줄을 셀 배열로 나눈다 (앞뒤 파이프 제거). */
const splitRow = (text) =>
  text
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());

const checkReadmePackageParity = (input = undefined) => {
  // input 주입은 테스트 격리용 — 미주입이면 실제 README.md·package.json을 읽는다
  const file = input?.file ?? README;
  let pkg;
  let lines;
  if (input) {
    ({ pkg, lines } = input);
  } else {
    if (!fs.existsSync(README) || !fs.existsSync(PKG)) {
      report(file, 1, "README.md 또는 package.json 없음 — 대조 불가");
      return;
    }
    pkg = JSON.parse(fs.readFileSync(PKG, "utf8"));
    lines = readLines(README);
  }

  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const scripts = pkg.scripts ?? {};

  // F-1. 기술 스택 표 — 패키지 실재 + 버전 사본 부재
  const stackSection = extractSection(lines, "기술 스택");
  if (!stackSection) {
    report(file, 1, '"## 기술 스택" 섹션 없음 — 패키지 대조 불가');
  } else {
    let checked = 0;
    for (const { line, text } of stackSection) {
      if (!text.trim().startsWith("|")) continue;
      const cells = splitRow(text);
      if (cells.length < 3) continue;

      const versionCell = cells.find((cell) => VERSION_CELL_RE.test(cell));
      if (versionCell !== undefined) {
        report(
          file,
          line,
          `기술 스택 표에 버전 문자열 "${versionCell}" — README는 버전을 복사하지 않는다 (정본은 package.json)`
        );
      }

      const nameMatch = /^`([^`]+)`$/.exec(cells[2]);
      if (!nameMatch) continue; // `-` 등 패키지가 없는 행
      const name = nameMatch[1];
      if (!(name in deps)) {
        report(file, line, `기술 스택 표의 \`${name}\` 이 package.json 의존성에 없음`);
        continue;
      }
      checked += 1;
    }
    if (checked === 0) {
      report(file, 1, "기술 스택 표에서 대조할 패키지 행을 하나도 찾지 못함 — 표 형식이 바뀐 것으로 의심");
    }
  }

  // F-2. 스크립트 표 ↔ package.json scripts (양방향)
  // prepare는 husky 설치용 라이프사이클 스크립트라 사람이 직접 실행하지 않는다.
  const SCRIPT_IGNORE = new Set(["prepare"]);
  const scriptSection = extractSection(lines, "스크립트");
  if (!scriptSection) {
    report(file, 1, '"## 스크립트" 섹션 없음 — 스크립트 대조 불가');
  } else {
    const documented = new Map();
    for (const { line, text } of scriptSection) {
      if (!text.trim().startsWith("|")) continue;
      const cells = splitRow(text);
      const nameMatch = /^`pnpm ([A-Za-z0-9:_-]+)`$/.exec(cells[0] ?? "");
      if (nameMatch) documented.set(nameMatch[1], line);
    }

    for (const [name, line] of documented) {
      if (!(name in scripts)) {
        report(file, line, `스크립트 표의 \`pnpm ${name}\` 이 package.json scripts에 없음`);
      }
    }
    for (const name of Object.keys(scripts)) {
      if (SCRIPT_IGNORE.has(name)) continue;
      if (!documented.has(name)) {
        report(file, 1, `package.json scripts의 \`${name}\` 이 README "## 스크립트" 표에 없음`);
      }
    }
  }
};

// ── G. 문서 코드 예제가 계약 리터럴을 가르치는지 ────────────────────────────
// eslint.config.mjs의 noContractLiterals가 src/에서 error로 막는 패턴을 문서가 정답으로
// 시연하면, 예제를 복사해 붙인 사람이 즉시 lint error를 맞는다. 규칙과 교재를 함께 묶는다.
//
// 코드펜스 **안**만 본다 — 산문이 런타임 쿠키의 실제 이름을 서술하는 것은 정당하다
// (예: "webAccessToken 쿠키가 없으면 …"). 정본을 정의하는 줄(`ACCESS_TOKEN: "webAccessToken"`)과
// ❌ 안티패턴 예제도 제외한다.
const CONTRACT_COOKIE_RE = /["'](web(?:AccessToken|RefreshToken|UserInfo))["']/;
// 라우트는 뒤에 쿼리·해시·하위 세그먼트가 붙은 변종까지 잡는다.
// (`"/login"`만 보면 `redirect("/login?error=no_token")` 같은 예제가 조용히 통과한다 —
//  eslint 쪽 selector도 정확 일치라 못 잡으므로, 문서 게이트가 유일한 방어선이다.)
// 백틱은 제외한다 — 마크다운 인라인 코드 스팬(`` `/login` 페이지 접속 ``)과 구분이 안 돼
// 산문 절차 설명까지 위반으로 잡힌다. 코드 리터럴은 따옴표 쪽만 본다.
const CONTRACT_ROUTE_RE = /["'](\/(?:login|signup))(?=[/?#"'])/;
// 정본을 정의하는 줄은 리터럴이 있어야 정상이다 (`ACCESS_TOKEN: "webAccessToken"`).
// 줄 시작이 아니라 어디에 있어도 인정한다 — 한 줄짜리 객체 정의도 통과시키기 위함.
const CONSTANT_DEF_RE = /\b(ACCESS_TOKEN|REFRESH_TOKEN|USER_INFO|LOGIN|SIGNUP|CALLBACK)\s*:/;
const ANTI_PATTERN_RE = /❌|안티패턴|하지 마|금지/;

// 코드펜스 판별은 CommonMark 규격을 따른다. `startsWith("```")`로 열 0만 보면
// 들여쓴 펜스(목록 항목 아래 2~3칸)를 통째로 놓쳐, 그 블록의 위반이 침묵 통과한다
// — 이 저장소의 CLAUDE.md·README.md·환경-변수.md가 실제로 들여쓴 펜스를 쓴다.
// 규격: 여는 펜스는 0~3칸 들여쓰기 + ``` 또는 ~~~ 3개 이상.
//       닫는 펜스는 같은 문자, 같거나 더 긴 길이, info string 없음.
const FENCE_RE = /^ {0,3}(`{3,}|~{3,})(.*)$/;

const checkContractLiterals = (file, lines) => {
  /** 열려 있는 펜스 정보 — null이면 산문 구간 */
  let fence = null;

  for (let i = 0; i < lines.length; i += 1) {
    const fenceMatch = FENCE_RE.exec(lines[i]);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      const char = marker[0];
      const info = fenceMatch[2];

      if (fence === null) {
        // 백틱 펜스의 info string에는 백틱이 올 수 없다(CommonMark)
        if (char === "`" && info.includes("`")) continue;
        fence = { char, length: marker.length };
        continue;
      }
      if (char === fence.char && marker.length >= fence.length && info.trim() === "") {
        fence = null;
        continue;
      }
      // 그 밖의 펜스 모양 줄은 코드블록 내부의 텍스트일 뿐이므로 그대로 검사 대상이 된다
    }
    if (fence === null) continue;

    const line = lines[i];
    if (CONSTANT_DEF_RE.test(line)) continue;

    // 같은 줄이나 바로 위아래가 ❌ 예제라고 밝히면 의도된 반례다
    const nearby = [lines[i - 1] ?? "", line, lines[i + 1] ?? ""].join("\n");
    if (ANTI_PATTERN_RE.test(nearby)) continue;

    const cookie = CONTRACT_COOKIE_RE.exec(line);
    if (cookie) {
      report(
        file,
        i + 1,
        `코드 예제가 쿠키명 "${cookie[1]}"을 하드코딩 — eslint noContractLiterals가 error로 막는 패턴이다. AUTH_COOKIE_KEYS(@/shared/constants)를 쓸 것`
      );
    }

    const route = CONTRACT_ROUTE_RE.exec(line);
    if (route) {
      report(
        file,
        i + 1,
        `코드 예제가 인증 라우트 "${route[1]}"를 하드코딩 — eslint noContractLiterals가 error로 막는 패턴이다. ROUTES(@/shared/constants)를 쓸 것`
      );
    }
  }
};

// ── H. 서버 페칭 정본(serverFetch) 우회를 문서가 가르치는지 ──────────────────
// CLAUDE.md의 데이터 페칭 표는 Server Component·Route Handler의 정본을 `serverFetch`로 못박는다.
// 그런데 문서가 "쿠키를 직접 읽어 fetch 헤더에 싣는" 수동 조합을 예제로 시연하면,
// 복사한 사람은 401 처리·절대 URL 확정·봉투 해제를 전부 손으로 다시 만들게 된다.
// 표적은 결함 문구가 아니라 **그 패턴이 반드시 포함하는 호출 조합**이다.
const MANUAL_SERVER_FETCH_COOKIE_RE = /getCookieServer\s*\(/;
const MANUAL_SERVER_FETCH_CALL_RE = /\bfetch\s*\(/;

const checkServerFetchBypass = (file, lines) => {
  let fence = null;
  /** 현재 펜스에서 관측한 것 */
  let seen = null;

  const flush = () => {
    if (seen && seen.cookieLine !== null && seen.fetchLine !== null && !seen.antiPattern) {
      report(
        file,
        seen.cookieLine + 1,
        "코드 예제가 서버 페칭을 getCookieServer + fetch로 손수 조립 — 정본은 serverFetch(@/shared/lib/server-fetch)다. " +
          "절대 URL 확정·토큰 부착·ApiResponse 봉투 해제를 그쪽이 담당한다"
      );
    }
    seen = null;
  };

  for (let i = 0; i < lines.length; i += 1) {
    const fenceMatch = FENCE_RE.exec(lines[i]);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      const char = marker[0];
      const info = fenceMatch[2];

      if (fence === null) {
        if (char === "`" && info.includes("`")) continue;
        fence = { char, length: marker.length };
        seen = { cookieLine: null, fetchLine: null, antiPattern: false };
        continue;
      }
      if (char === fence.char && marker.length >= fence.length && info.trim() === "") {
        flush();
        fence = null;
        continue;
      }
    }
    if (fence === null || seen === null) continue;

    const line = lines[i];
    // 블록 자체가 ❌ 반례라고 밝히면 의도된 시연이다
    if (ANTI_PATTERN_RE.test(line)) seen.antiPattern = true;
    if (seen.cookieLine === null && MANUAL_SERVER_FETCH_COOKIE_RE.test(line)) seen.cookieLine = i;
    if (seen.fetchLine === null && MANUAL_SERVER_FETCH_CALL_RE.test(line)) seen.fetchLine = i;
  }
};

// ── 테스트 훅 ───────────────────────────────────────────────────────────────
// 검사 G의 코드펜스 파서는 한 번 규격을 어겨 들여쓴 펜스를 통째로 놓친 적이 있다.
// 게이트가 조용히 약해지면 어떤 게이트도 그것을 잡지 못하므로, 검사 A~H 전부를
// 문자열 입력만으로 격리 실행할 수 있게 노출한다
// (scripts/__tests__/validate-docs.test.mjs).

/** 격리 실행: 검사 하나를 돌리고 그 사이 쌓인 위반 목록만 돌려준다 */
const capture = (fn) => {
  const before = violations.length;
  fn();
  return violations.splice(before);
};
const toLines = (text) => text.split("\n");

export const __testing = {
  checkContractLiterals,
  checkServerFetchBypass,
  runStylesCssLayer: (text) => capture(() => checkStylesCssLayer("(memory)", toLines(text))),
  runDeprecatedStructure: (text) => capture(() => checkDeprecatedStructure("(memory)", toLines(text))),
  runNpmUsage: (text) => capture(() => checkNpmUsage("(memory)", toLines(text))),
  /** texts: design·logic·connect-api 순의 문서 내용 배열 — null은 "파일 없음"을 뜻한다 */
  runDodParity: (texts) =>
    capture(() =>
      checkDodParity(texts.map((text, i) => ({ file: `(memory-${i})`, lines: text === null ? null : toLines(text) })))
    ),
  runGlobalHarnessPaths: (text) => capture(() => checkGlobalHarnessPaths("(memory)", toLines(text))),
  runReadmePackageParity: (readmeText, pkg) =>
    capture(() => checkReadmePackageParity({ file: "(memory)", lines: toLines(readmeText), pkg })),
  runDependencyVersionCopies: (text, depNames) =>
    capture(() => checkDependencyVersionCopies("(memory)", toLines(text), buildDependencyCopyPatterns(depNames))),
  runContractLiterals: (text) => capture(() => checkContractLiterals("(memory)", toLines(text))),
  runServerFetchBypass: (text) => capture(() => checkServerFetchBypass("(memory)", toLines(text))),
};

// ── 실행 ────────────────────────────────────────────────────────────────────
// import 시에는 돌지 않는다 — 테스트가 파서만 격리해 부를 수 있어야 한다.
const isMain = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const mdFiles = collectMarkdownFiles(ROOT);
  const pkgForCopies = fs.existsSync(PKG) ? JSON.parse(fs.readFileSync(PKG, "utf8")) : {};
  const dependencyCopyPatterns = buildDependencyCopyPatterns(
    Object.keys({ ...pkgForCopies.dependencies, ...pkgForCopies.devDependencies })
  );

  for (const file of mdFiles) {
    const rel = path.relative(ROOT, file);
    const lines = readLines(file);

    checkStylesCssLayer(file, lines);
    checkGlobalHarnessPaths(file, lines);
    checkContractLiterals(file, lines);
    checkServerFetchBypass(file, lines);
    checkDependencyVersionCopies(file, lines, dependencyCopyPatterns);

    if (rel.startsWith("docs/") || rel.startsWith(".claude/")) {
      checkDeprecatedStructure(file, lines);
    }
    if (rel.startsWith(".claude/commands/") || rel.startsWith(".claude/agents/")) {
      checkNpmUsage(file, lines);
    }
  }

  checkDodParity();
  checkReadmePackageParity();

  if (violations.length > 0) {
    for (const v of violations) console.error(v);
    console.error(`\nvalidate-docs: 위반 ${violations.length}건`);
    process.exit(1);
  }
  console.log(`validate-docs: 위반 0건 (검사한 .md ${mdFiles.length}개)`);
}
