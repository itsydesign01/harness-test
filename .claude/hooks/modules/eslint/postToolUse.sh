#!/bin/bash
# eslint — JS/TS 파일 저장 후 eslint --fix 실행. 자동 수정 후에도 남은 에러와 경고는 Claude에게 돌려준다(exit 2).
# 경고도 돌려준다: exit 0이면 에이전트가 경고를 보지 못해 warn 규칙(react-hooks 등)이 남은 채 커밋된다.
# 동작 조건: 프로젝트 루트에 eslint 설정 파일과 node_modules/.bin/eslint가 있을 때
ROOT="$HOOK_PROJECT_DIR"
FILE="$HOOK_FILE_PATH"

case "$FILE" in
    *.js|*.jsx|*.ts|*.tsx|*.mjs|*.cjs) ;;
    *) exit 0 ;;
esac
compgen -G "$ROOT/eslint.config.*" >/dev/null || compgen -G "$ROOT/.eslintrc*" >/dev/null || exit 0
BIN="$ROOT/node_modules/.bin/eslint"
[[ -x "$BIN" ]] || exit 0

if OUT=$(cd "$ROOT" && "$BIN" --fix --no-warn-ignored --max-warnings 0 "$FILE" 2>&1); then
    exit 0
fi
echo "[eslint] $(basename "$FILE") — 자동 수정 후에도 남은 문제가 있습니다:" >&2
echo "$OUT" | head -n 40 >&2
exit 2
