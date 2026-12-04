#!/bin/bash
# prettier — 파일 저장 후 prettier --write 실행. 포맷에 실패(문법 오류 등)하면 Claude에게 돌려준다(exit 2).
# 동작 조건: 프로젝트 루트에 prettier 설정과 node_modules/.bin/prettier가 있을 때
# .prettierignore는 루트에서 실행해 그대로 따른다.
ROOT="$HOOK_PROJECT_DIR"
FILE="$HOOK_FILE_PATH"

case "$FILE" in
    *.js|*.jsx|*.ts|*.tsx|*.mjs|*.cjs|*.json|*.css|*.scss|*.md) ;;
    *) exit 0 ;;
esac
compgen -G "$ROOT/.prettierrc*" >/dev/null || compgen -G "$ROOT/prettier.config.*" >/dev/null \
    || grep -q '"prettier"[[:space:]]*:[[:space:]]*[{"]' "$ROOT/package.json" 2>/dev/null || exit 0
BIN="$ROOT/node_modules/.bin/prettier"
[[ -x "$BIN" ]] || exit 0

if OUT=$(cd "$ROOT" && "$BIN" --write --ignore-unknown --log-level warn "$FILE" 2>&1); then
    exit 0
fi
echo "[prettier] $(basename "$FILE") — 포맷에 실패했습니다:" >&2
echo "$OUT" | head -n 20 >&2
exit 2
