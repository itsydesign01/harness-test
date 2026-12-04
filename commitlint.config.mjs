/**
 * commitlint 설정 — 커밋 메시지 규칙을 기계로 강제한다.
 *
 * 규칙의 정본은 [.github/github_rules.md](.github/github_rules.md)의 "커밋 메시지 규칙"이다.
 * 이 파일은 그 문서에서 **기계로 판정 가능한 항목만** 옮긴 것이다.
 * 문서의 타입 표를 고치면 아래 type-enum도 함께 고쳐야 한다.
 *
 * 형식: `타입: 작업내용 (#이슈번호)`
 * 예:   `feat: 로그인 이메일 유효성 검사 추가 (#12)`
 *
 * 검사하지 않는 것(사람 판단 영역): "어떻게"보다 "무엇"과 "왜"를 쓰라는 지침,
 * 제목 50자 권장(아래 하드 상한은 100자 — 한글 제목이 50자를 넘는 경우가 흔하다).
 */

/** @type {import("@commitlint/types").UserConfig} */
export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    // github_rules.md의 커밋 타입 13종
    "type-enum": [
      2,
      "always",
      [
        "feat",
        "add",
        "fix",
        "bugfix",
        "refactor",
        "style",
        "cleanup",
        "remove",
        "move",
        "docs",
        "chore",
        "gitfix",
        "test",
      ],
    ],
    "type-empty": [2, "never"],
    // 한글 제목이 대부분이라 대소문자 규칙은 의미가 없다.
    "subject-case": [0],
    "subject-empty": [2, "never"],
    // "제목 끝에 마침표 사용 금지"
    "subject-full-stop": [2, "never", "."],
    // 권장은 50자, 하드 상한은 100자 (conventional 기본 72자는 한글 제목에 너무 짧다)
    "header-max-length": [2, "always", 100],
    // 본문·꼬리말은 자유 형식으로 둔다.
    "body-max-line-length": [0],
    "footer-max-line-length": [0],
  },
};
