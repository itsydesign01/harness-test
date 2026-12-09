// DS negative + FieldErrorText 병기 검출 — next16-boilerplate .claude/hooks/quality-check.js(8번 검사)에서 옮겼다.
// DS TextField/TextBox/ComboBox는 negative prop이 오류 문구·링·aria를 직접 렌더하므로 같은 필드에
// FieldErrorText를 덧붙이면 문구가 두 번 나온다. 한 파일에서 필드마다 다른 방식을 쓰는 것은 정상이라
// 파일 단위가 아니라 "같은 필드 그룹"(negative 입력이 끝난 곳부터 다른 필드 경계 전까지) 단위로 판정한다.
// 사용: node check.mjs <파일>  → 충돌을 한 줄에 하나씩 출력한다(없으면 출력 없음).
import fs from 'node:fs';

const file = process.argv[2];
let src;
try {
  src = fs.readFileSync(file, 'utf8');
} catch {
  process.exit(0);
}

// 주석을 같은 길이의 공백으로 바꿔 오프셋·줄 번호를 유지한다
const stripped = src
  .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
  .replace(/(^|[^:])\/\/[^\n]*/g, (m, p1) => p1 + ' '.repeat(m.length - p1.length));

if (!/<FieldErrorText\b/.test(stripped)) process.exit(0);

const NEGATIVE_INPUTS = ['TextField', 'TextBox', 'ComboBox'];
// 필드성 intrinsic 요소 — 이게 끼면 다른 필드다. div/span/p/label 등 래핑 요소는 경계가 아니다.
const INTRINSIC_FIELD_TAGS = new Set(['input', 'select', 'textarea']);

// JSX 여는 태그를 depth/문자열을 추적하며 읽어 depth 0의 속성 텍스트만 모은다
// (inputProps={{ ... }} 안이나 문자열 값 안의 `negative`는 속성이 아니므로 제외된다).
const readJsxOpenTag = (s, tagStart) => {
  let depth = 0;
  let quote = null;
  let attrText = '';
  for (let i = tagStart + 1; i < s.length; i++) {
    const ch = s[i];
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '{' || ch === '(' || ch === '[') {
      depth++;
      continue;
    }
    if (ch === '}' || ch === ')' || ch === ']') {
      depth--;
      continue;
    }
    if (depth < 0) return null;
    if (depth === 0) {
      if (ch === '>') return { tagEnd: i, selfClosing: s[i - 1] === '/', attrText };
      attrText += ch;
    }
  }
  return null;
};

const findElementEnd = (s, name, tag) => {
  if (tag.selfClosing) return tag.tagEnd;
  const closeAt = s.indexOf(`</${name}`, tag.tagEnd);
  if (closeAt === -1) return tag.tagEnd;
  const closeEnd = s.indexOf('>', closeAt);
  return closeEnd === -1 ? tag.tagEnd : closeEnd;
};

// 문자열 리터럴·HTML 엔티티를 같은 길이 공백으로 치환 — 그 안의 `<div`·`;`가 경계로 오인되지 않게.
const blankLiterals = (s) =>
  s
    .replace(/"[^"\n]*"|'[^'\n]*'|`[^`]*`/g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/&[a-zA-Z#][\w]*;/g, (m) => ' '.repeat(m.length));

// negative 입력의 끝과 FieldErrorText 사이가 "다른 필드로 넘어갔는지" 판정한다.
const leavesFieldGroup = (rawGap) => {
  const gap = blankLiterals(rawGap);
  // 1) 문·선언 경계 — 다른 컴포넌트/다른 return 블록
  if (/;|\b(?:return|const|let|var|function|class|export)\b/.test(gap)) return true;
  // 2) 짝 없는 닫는 괄호 — negative 입력을 감싸던 표현식·콜백을 빠져나감
  let depth = 0;
  for (const ch of gap) {
    if (ch === '{' || ch === '(' || ch === '[') depth++;
    else if (ch === '}' || ch === ')' || ch === ']') {
      depth--;
      if (depth < 0) return true;
    }
  }
  // 3) 다른 필드 요소가 열림 — 컴포넌트(대문자 시작)와 input/select/textarea만 경계
  const tagRe = /<([A-Za-z][\w.]*)/g;
  let t;
  while ((t = tagRe.exec(gap)) !== null) {
    if (/^[A-Z]/.test(t[1]) || INTRINSIC_FIELD_TAGS.has(t[1])) return true;
  }
  // 4) 태그 없는 변수 노드(`{termsFieldNode}`) — 다른 필드가 렌더될 수 있다. 속성값(`={x}`)은 제외
  if (/(?:^|[^=])\{\s*[A-Za-z_$][\w$]*(?:\??\.[\w$]+)*\s*\}/.test(gap)) return true;
  // 5) 조건부 렌더 JSX 래퍼(`{cond && (`) — 무관한 커스텀 필드를 조건부로 감싼 블록
  if (/\{\s*[A-Za-z_$][\w$]*(?:\??\.[\w$]+)*\s*&&\s*\(/.test(gap)) return true;
  return false;
};

const lineOf = (index) => stripped.slice(0, index).split('\n').length;

const negativeElements = [];
for (const name of NEGATIVE_INPUTS) {
  const openRe = new RegExp(`<${name}\\b`, 'g');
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
if (negativeElements.length === 0) process.exit(0);
negativeElements.sort((a, b) => a.end - b.end);

const fieldErrorRe = /<FieldErrorText\b/g;
let f;
while ((f = fieldErrorRe.exec(stripped)) !== null) {
  let prev = null;
  for (const el of negativeElements) {
    if (el.end < f.index) prev = el;
    else break;
  }
  if (!prev) continue;
  if (leavesFieldGroup(stripped.slice(prev.end + 1, f.index))) continue;
  console.log(`${prev.name}(${lineOf(prev.start)}행) + FieldErrorText(${lineOf(f.index)}행)`);
}
