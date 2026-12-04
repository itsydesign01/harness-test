#!/bin/bash
# vitest — JS/TS 파일 저장 후 그 파일과 관련된 테스트만 실행(vitest related). 실패하면 Claude에게 돌려준다(exit 2).
# 동작 조건: vitest.config.* 또는 package.json의 vitest 의존성, 그리고 node_modules/.bin/vitest가 있을 때
ROOT="$HOOK_PROJECT_DIR"
FILE="$HOOK_FILE_PATH"

case "$FILE" in
    *.js|*.jsx|*.ts|*.tsx|*.mjs) ;;
    *) exit 0 ;;
esac
compgen -G "$ROOT/vitest.config.*" >/dev/null || grep -q '"vitest"' "$ROOT/package.json" 2>/dev/null || exit 0
BIN="$ROOT/node_modules/.bin/vitest"
[[ -x "$BIN" ]] || exit 0

if OUT=$(cd "$ROOT" && "$BIN" related --run --passWithNoTests "$FILE" 2>&1); then
    exit 0
fi
echo "[vitest] $(basename "$FILE") 관련 테스트가 실패했습니다:" >&2
echo "$OUT" | tail -n 40 >&2
exit 2
