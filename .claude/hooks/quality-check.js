/**
 * 프로젝트 품질 체크 Hook
 * PostToolUse (Edit|Write) 시 자동 실행
 *
 * 🔴 Block (exit 2): 반드시 수정해야 하는 항목
 * ⚠️ Warn (systemMessage): 검토가 필요한 항목
 */
const fs = require("fs");
const path = require("path");

let input = {};
try {
  input = JSON.parse(fs.readFileSync("/dev/stdin", "utf8"));
} catch (e) {
  /* stdin 파싱 실패 시 빈 입력으로 진행 (fail-open) — 훅 입력 문제로 편집을 차단하지 않는다 */
}
const file = input.tool_input?.file_path || "";

// ─── 이미지 파일 체크 ───────────────────────────────────
if (file.match(/\.(png|jpg|jpeg|webp|gif)$/i)) {
  try {
    const stats = fs.statSync(file);
    if (stats.size > 1048576) {
      const mb = (stats.size / 1048576).toFixed(1);
      process.stderr.write(`🔴 이미지 ${mb}MB — 1MB 초과. Next.js Image 400 에러 발생함. 리사이즈 필수`);
      process.exit(2);
    }
  } catch (e) {
    /* 파일 없으면 무시 */
  }
  process.exit(0);
}

// ─── TSX/TS 파일만 체크 ─────────────────────────────────
if (!file.match(/\.tsx?$/)) process.exit(0);

let content;
try {
  content = fs.readFileSync(file, "utf8");
} catch (e) {
  process.exit(0);
}

const errors = [];
const warnings = [];

// ─── 🔴 1. dark: 클래스 감지 (BLOCK) ───────────────────
// 객체 리터럴 키(`dark: {...}`)·주석 언급까지 차단하던 오탐을 막기 위해
// className/class 속성값과 cn() 인자 안의 클래스 토큰만 검사한다.
// 주석을 같은 길이의 공백으로 치환한다 — 아래 검사들이 원본과 동일한 오프셋/줄 번호를 쓸 수 있어야 한다.
const stripComments = (src) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/(^|[^:])\/\/[^\n]*/g, (m, p1) => p1 + " ".repeat(m.length - p1.length));

const readBalanced = (src, openIndex, open, close) => {
  let depth = 0;
  for (let i = openIndex; i < src.length; i++) {
    if (src[i] === open) depth++;
    else if (src[i] === close) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
};

const collectClassRanges = (src) => {
  const ranges = [];

  const attrRe = /\bclass(?:Name)?\s*=\s*/g;
  let m;
  while ((m = attrRe.exec(src)) !== null) {
    const start = m.index + m[0].length;
    const ch = src[start];
    if (ch === '"' || ch === "'" || ch === "`") {
      const end = src.indexOf(ch, start + 1);
      if (end === -1) break;
      ranges.push([start, end]);
      attrRe.lastIndex = end + 1;
    } else if (ch === "{") {
      const end = readBalanced(src, start, "{", "}");
      if (end === -1) break;
      ranges.push([start, end]);
      attrRe.lastIndex = end + 1;
    }
  }

  const cnRe = /\bcn\s*\(/g;
  while ((m = cnRe.exec(src)) !== null) {
    const open = m.index + m[0].length - 1;
    const end = readBalanced(src, open, "(", ")");
    if (end === -1) break;
    ranges.push([open, end]);
    cnRe.lastIndex = end + 1;
  }

  // 변수에 담아 쓰는 클래스 목록 — 클래스 토큰만으로 이루어진 문자열 리터럴만 인정
  const stringRe = /"([^"\n]*)"|'([^'\n]*)'|`([^`]*)`/g;
  while ((m = stringRe.exec(src)) !== null) {
    const value = m[1] ?? m[2] ?? m[3] ?? "";
    if (!value || !/^[\w\s:[\]()#%./,$@{}+*-]*$/.test(value)) continue;
    // 허용 문자셋만으로는 일반 문장도 통과하므로, 클래스 목록의 형태 특성('-'/':' 포함 토큰이 다수)으로 산문을 걸러낸다
    const tokens = value.trim().split(/\s+/);
    const classLike = tokens.filter((t) => /[-:]/.test(t)).length;
    if (tokens.length > 3 && classLike / tokens.length < 0.5) continue;
    ranges.push([m.index, m.index + m[0].length - 1]);
  }

  return ranges;
};

// 클래스 토큰으로서의 dark: — 뒤에 유틸리티 이름이 바로 붙는 경우만 (`dark: {` 같은 키는 제외)
const DARK_UTILITY = /(?:^|[\s"'`:[({])dark:[\w[-]/g;
const stripped = stripComments(content);
const classRanges = collectClassRanges(stripped);
let darkCount = 0;
let darkMatch;
while ((darkMatch = DARK_UTILITY.exec(stripped)) !== null) {
  const at = darkMatch.index;
  if (classRanges.some(([start, end]) => at >= start && at <= end)) darkCount++;
}
if (darkCount > 0) {
  errors.push(`dark: 클래스 ${darkCount}개 감지됨 — 이 프로젝트는 다크모드 미사용. 반드시 제거`);
}

// ─── ⚠️ 2. 하드코딩 spacing 감지 ───────────────────────
if (file.match(/\.tsx$/)) {
  const spacingPatterns = content.match(/(?:px|py|pl|pr|pt|pb|p|mx|my|ml|mr|mt|mb|m|gap)-\[\d+px\]/g);
  if (spacingPatterns && spacingPatterns.length > 0) {
    const unique = [...new Set(spacingPatterns)];
    warnings.push(
      `하드코딩 spacing ${unique.length}개: ${unique.slice(0, 5).join(", ")}${unique.length > 5 ? " 외 " + (unique.length - 5) + "개" : ""} — DS spacing 토큰(예: --spacing-webResponsive-*) 또는 스케일(p-4 등) 사용 검토`
    );
  }
}

// ─── ℹ️ 3. (제거됨) 불완전 반응형 브레이크포인트 감지 ────
// 구 @itandsy/react-common preset은 range-based screens라 sm/md/lg 4개 전부 명시가 필요했으나,
// 이 프로젝트는 Tailwind v4 + @itandsy/design-system(min-width mobile-first)이라
// `md:flex-row` 단독 사용이 정상이다 — 4개 전부 요구하던 규칙은 오탐이 되어 제거함.

// ─── ⚠️ 4. cn() 미사용 감지 ────────────────────────────
// className={...} 표현식이 여러 줄에 걸칠 수 있으므로(삼항 분기 등) 줄 단위가 아니라
// 괄호 균형으로 표현식 전체를 모아 그 안의 cn( 호출 여부를 판정한다.
if (file.match(/\.tsx$/)) {
  let cnMissCount = 0;
  const classExprRe = /\bclassName\s*=\s*\{/g;
  let cm;
  while ((cm = classExprRe.exec(stripped)) !== null) {
    const open = cm.index + cm[0].length - 1;
    const end = readBalanced(stripped, open, "{", "}");
    if (end === -1) break;
    const expr = stripped.slice(open + 1, end).trim();
    // props.className 전달이나 단순 변수는 제외
    if (!/^[\w.]+$/.test(expr) && !/\bcn\s*\(/.test(expr)) cnMissCount++;
    classExprRe.lastIndex = end + 1;
  }

  if (cnMissCount > 0) {
    warnings.push(`className={} ${cnMissCount}곳에서 cn() 미사용 — Tailwind 클래스 충돌 위험. cn() 유틸리티 사용 권장`);
  }
}

// ─── ⚠️ 5. Props 타입 파일 분리 체크 ───────────────────
// UI 컴포넌트(shared/ui·components/·layouts)만 대상. Provider·래퍼처럼 파일 로컬 Props를
// 두는 곳까지 요구하면 오탐이 된다. 이 저장소는 형제 `.type.ts` 외에 shared/types 집중도 허용한다.
const isUiComponentFile = /[/\\](shared[/\\]ui|components|layouts)[/\\]/.test(file);

if (
  file.match(/\.tsx$/) &&
  isUiComponentFile &&
  !file.includes("index.") &&
  !file.includes("page.") &&
  !file.includes("layout.") &&
  !file.includes("loading.") &&
  !file.includes("error.") &&
  !file.includes("not-found.") &&
  !file.includes("__tests__")
) {
  const dir = path.dirname(file);
  const basename = path.basename(file, ".tsx");
  const typeFile = path.join(dir, `${basename}.type.ts`);
  const hasPropsDefinition = /(?:type|interface)\s+\w*Props\b/.test(content);
  // shared/types에서 Props를 가져다 쓰는 파일은 이미 분리된 것으로 본다
  const importsSharedProps = /import\s+type\s*\{[^}]*Props[^}]*\}\s*from\s*["']@\/shared\/types/.test(content);

  if (hasPropsDefinition && !importsSharedProps && !fs.existsSync(typeFile)) {
    warnings.push(
      `${basename}.type.ts 파일 없음 — Props 타입은 형제 \`.type.ts\` 또는 \`shared/types\`로 분리 필요`
    );
  }
}

// ─── ⚠️ 6. @itandsy/design-system 컴포넌트 재구현 감지 ──
const DS_COMPONENTS = [
  "Button",
  "Chip",
  "Badge",
  "Label",
  "TextField",
  "TextBox",
  "SelectBox",
  "ComboBox",
  "Dialog",
  "BottomSheet",
  "DropdownMenu",
  "Tooltip",
  "Divider",
  "Switch",
  "Radio",
  "CheckBox",
  "RoundCheckBox",
  "Tabs",
  "Segment",
  "Toast",
  "Skeleton",
  "TopNavigation",
  "AdminCard",
  "AdminEdit",
  "TitleBar",
  "SubTitleBar",
  "AdminTableCard",
  "List",
  "Option",
  "LoginButton",
  "SpecialButton",
  "Actions",
  "Thumbnail",
  "DetailCard",
  "Login",
  "Menu",
  "SubMenu",
];

if (file.match(/\.tsx$/)) {
  const componentName = path.basename(file, ".tsx");
  if (DS_COMPONENTS.includes(componentName)) {
    warnings.push(
      `${componentName}은 @itandsy/design-system에 이미 존재 — 새로 만들지 말고 라이브러리에서 import 필수`
    );
  }
}

// ─── ⚠️ 7. 추측 구현 감지 (placeholder/더미 패턴) ──────
if (file.match(/\.tsx$/)) {
  const placeholderPatterns = [];

  if (/bg-gradient-to-/.test(content) && /src\/features\//.test(file)) {
    placeholderPatterns.push("bg-gradient (placeholder 의심)");
  }
  if (/Lorem ipsum/i.test(content)) {
    placeholderPatterns.push("Lorem ipsum 더미 텍스트");
  }
  if (/placeholder\.(png|jpg|svg)/i.test(content)) {
    placeholderPatterns.push("placeholder 이미지 파일");
  }

  if (placeholderPatterns.length > 0) {
    warnings.push(
      `추측/placeholder 패턴 감지: ${placeholderPatterns.join(", ")} — Figma 에셋을 다운로드해서 사용할 것`
    );
  }
}

// ─── 🔴 8. DS negative + FieldErrorText 병기 감지 (BLOCK) ─
// DS TextField/TextBox/ComboBox는 negative prop이 오류 문구·링·aria를 직접 렌더한다.
// 같은 필드에 FieldErrorText를 덧붙이면 문구가 두 번 나온다.
// 한 파일에 여러 필드가 있고 각각 다른 방식을 쓰는 것(SelectBox+FieldErrorText / TextField+negative)은
// 정상이므로, 파일 단위가 아니라 "같은 필드 그룹" 단위로만 판정한다.
// 필드 그룹 = negative 입력이 끝난 지점부터, 아래 경계 중 하나를 만나기 전까지의 JSX 영역.
const NEGATIVE_INPUTS = ["TextField", "TextBox", "ComboBox"];

// 필드성 intrinsic 요소 — 이게 끼면 다른 필드다. div/span/p/label 등 래핑 요소는 경계가 아니다.
const INTRINSIC_FIELD_TAGS = new Set(["input", "select", "textarea"]);

// JSX 여는 태그를 depth/문자열을 추적하며 읽어 depth 0의 속성 텍스트만 모은다
// (inputProps={{ ... }} 안이나 문자열 값 안의 `negative`는 속성이 아니므로 제외된다).
const readJsxOpenTag = (src, tagStart) => {
  let depth = 0;
  let quote = null;
  let attrText = "";

  for (let i = tagStart + 1; i < src.length; i++) {
    const ch = src[i];
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      continue;
    }
    if (ch === "{" || ch === "(" || ch === "[") {
      depth++;
      continue;
    }
    if (ch === "}" || ch === ")" || ch === "]") {
      depth--;
      continue;
    }
    if (depth < 0) return null;
    if (depth === 0) {
      if (ch === ">") return { tagEnd: i, selfClosing: src[i - 1] === "/", attrText };
      attrText += ch;
    }
  }
  return null;
};

const findElementEnd = (src, name, tag) => {
  if (tag.selfClosing) return tag.tagEnd;
  const closeAt = src.indexOf(`</${name}`, tag.tagEnd);
  if (closeAt === -1) return tag.tagEnd;
  const closeEnd = src.indexOf(">", closeAt);
  return closeEnd === -1 ? tag.tagEnd : closeEnd;
};

// 문자열 리터럴·HTML 엔티티를 같은 길이 공백으로 치환 — 그 안의 `<div`·`;`가 경계로 오인되지 않게.
const blankLiterals = (src) =>
  src
    .replace(/"[^"\n]*"|'[^'\n]*'|`[^`]*`/g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/&[a-zA-Z#][\w]*;/g, (m) => " ".repeat(m.length));

// negative 입력의 끝과 FieldErrorText 사이가 "다른 필드로 넘어갔는지" 판정한다.
const leavesFieldGroup = (rawGap) => {
  const gap = blankLiterals(rawGap);

  // 1) 문·선언 경계 — 다른 컴포넌트/다른 return 블록
  if (/;|\b(?:return|const|let|var|function|class|export)\b/.test(gap)) return true;

  // 2) 짝 없는 닫는 괄호 — negative 입력을 감싸던 표현식·콜백을 빠져나감
  let depth = 0;
  for (const ch of gap) {
    if (ch === "{" || ch === "(" || ch === "[") depth++;
    else if (ch === "}" || ch === ")" || ch === "]") {
      depth--;
      if (depth < 0) return true;
    }
  }

  // 3) 다른 필드 요소가 열림. 컴포넌트(대문자 시작)와 input/select/textarea만 경계로 치고,
  //    div/span/p/label 같은 래핑 요소는 통과시킨다(오류 문구를 감싸는 흔한 패턴).
  const tagRe = /<([A-Za-z][\w.]*)/g;
  let t;
  while ((t = tagRe.exec(gap)) !== null) {
    if (/^[A-Z]/.test(t[1]) || INTRINSIC_FIELD_TAGS.has(t[1])) return true;
  }

  // 4) 태그 없는 변수 노드(`{termsFieldNode}`) — 다른 필드가 렌더될 수 있으므로 경계로 본다.
  //    속성값(`className={cls}`)은 `=` 뒤라 제외된다.
  if (/(?:^|[^=])\{\s*[A-Za-z_$][\w$]*(?:\??\.[\w$]+)*\s*\}/.test(gap)) return true;

  // 5) 조건부 렌더 JSX 래퍼(`{cond && (`) — 규칙 4의 자매 패턴. 무관한 커스텀 필드를
  //    조건부로 감싼 블록(예: `{isCustomError && (<div>…FieldErrorText…</div>)}`)은 다른 필드 그룹이다.
  if (/\{\s*[A-Za-z_$][\w$]*(?:\??\.[\w$]+)*\s*&&\s*\(/.test(gap)) return true;

  return false;
};

if (file.match(/\.tsx$/) && /<FieldErrorText\b/.test(stripped)) {
  const lineOf = (index) => stripped.slice(0, index).split("\n").length;

  // negative를 넘긴 DS 입력 요소들의 끝 위치 수집
  const negativeElements = [];
  for (const name of NEGATIVE_INPUTS) {
    const openRe = new RegExp(`<${name}\\b`, "g");
    let m;
    while ((m = openRe.exec(stripped)) !== null) {
      const tag = readJsxOpenTag(stripped, m.index);
      // 편집 중이라 태그 하나가 미완성이어도 뒤 필드는 계속 검사한다
      if (!tag) {
        openRe.lastIndex = m.index + name.length + 1;
        continue;
      }
      if (/\bnegative\b/.test(tag.attrText)) {
        negativeElements.push({ name, start: m.index, end: findElementEnd(stripped, name, tag) });
      }
      openRe.lastIndex = tag.tagEnd + 1;
    }
  }

  if (negativeElements.length > 0) {
    negativeElements.sort((a, b) => a.end - b.end);

    const conflicts = [];
    const fieldErrorRe = /<FieldErrorText\b/g;
    let f;
    while ((f = fieldErrorRe.exec(stripped)) !== null) {
      // 바로 앞에 끝난 negative 입력 요소
      let prev = null;
      for (const el of negativeElements) {
        if (el.end < f.index) prev = el;
        else break;
      }
      if (!prev) continue;

      if (leavesFieldGroup(stripped.slice(prev.end + 1, f.index))) continue;

      conflicts.push(`${prev.name}(${lineOf(prev.start)}행) + FieldErrorText(${lineOf(f.index)}행)`);
    }

    if (conflicts.length > 0) {
      errors.push(
        `DS negative와 FieldErrorText 병기 ${conflicts.length}곳: ${conflicts.join(", ")} — 오류 문구가 중복 렌더됨. ` +
          `negative를 쓰는 입력(TextField/TextBox/ComboBox)에서는 FieldErrorText를 제거할 것 ` +
          `(FieldErrorText는 SelectBox·CheckBox·Radio·Switch·커스텀 필드 전용)`
      );
    }
  }
}

// ─── 결과 출력 ──────────────────────────────────────────
if (errors.length > 0) {
  process.stderr.write("🔴 " + errors.join("\n🔴 "));
  process.exit(2);
}

if (warnings.length > 0) {
  const msg = warnings.map((w) => "- " + w).join("\n");
  console.log(
    JSON.stringify({
      continue: true,
      systemMessage: `⚠️ 프로젝트 규칙 경고 (${file.split(/[/\\]/).pop()}):\n${msg}`,
    })
  );
}
