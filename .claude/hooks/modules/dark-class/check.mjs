// dark: 클래스 검출 — next16-boilerplate .claude/hooks/quality-check.js(1번 검사)에서 옮겼다.
// 객체 키(`dark: {...}`)·주석 언급은 오탐이므로, className/class 속성값·cn() 인자·클래스 목록 모양의
// 문자열 안에서 유틸리티가 바로 붙은 `dark:`만 센다.
// 사용: node check.mjs <파일>  → 검출 줄 번호를 한 줄에 하나씩 출력한다(없으면 출력 없음).
import fs from 'node:fs';

const file = process.argv[2];
let src;
try {
  src = fs.readFileSync(file, 'utf8');
} catch {
  process.exit(0);
}

// 주석을 같은 길이의 공백으로 바꿔 오프셋·줄 번호를 유지한다
const stripComments = (s) =>
  s
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:])\/\/[^\n]*/g, (m, p1) => p1 + ' '.repeat(m.length - p1.length));

const readBalanced = (s, openIndex, open, close) => {
  let depth = 0;
  for (let i = openIndex; i < s.length; i++) {
    if (s[i] === open) depth++;
    else if (s[i] === close) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
};

const collectClassRanges = (s) => {
  const ranges = [];
  let m;

  const attrRe = /\bclass(?:Name)?\s*=\s*/g;
  while ((m = attrRe.exec(s)) !== null) {
    const start = m.index + m[0].length;
    const ch = s[start];
    let end = -1;
    if (ch === '"' || ch === "'" || ch === '`') end = s.indexOf(ch, start + 1);
    else if (ch === '{') end = readBalanced(s, start, '{', '}');
    else continue;
    if (end === -1) break;
    ranges.push([start, end]);
    attrRe.lastIndex = end + 1;
  }

  const cnRe = /\bcn\s*\(/g;
  while ((m = cnRe.exec(s)) !== null) {
    const open = m.index + m[0].length - 1;
    const end = readBalanced(s, open, '(', ')');
    if (end === -1) break;
    ranges.push([open, end]);
    cnRe.lastIndex = end + 1;
  }

  // 변수에 담아 쓰는 클래스 목록 — 클래스 토큰 모양의 문자열만 인정하고 산문은 거른다
  const stringRe = /"([^"\n]*)"|'([^'\n]*)'|`([^`]*)`/g;
  while ((m = stringRe.exec(s)) !== null) {
    const value = m[1] ?? m[2] ?? m[3] ?? '';
    if (!value || !/^[\w\s:[\]()#%./,$@{}+*-]*$/.test(value)) continue;
    const tokens = value.trim().split(/\s+/);
    const classLike = tokens.filter((t) => /[-:]/.test(t)).length;
    if (tokens.length > 3 && classLike / tokens.length < 0.5) continue;
    ranges.push([m.index, m.index + m[0].length - 1]);
  }

  return ranges;
};

const stripped = stripComments(src);
const ranges = collectClassRanges(stripped);
const DARK_UTILITY = /(?:^|[\s"'`:[({])dark:[\w[-]/g;
const lines = new Set();
let d;
while ((d = DARK_UTILITY.exec(stripped)) !== null) {
  const at = d.index;
  if (ranges.some(([a, b]) => at >= a && at <= b)) {
    lines.add(stripped.slice(0, at).split('\n').length);
  }
}
for (const n of lines) console.log(n);
