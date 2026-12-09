#!/bin/bash
# ts-check — TS 파일 저장 후 프로젝트 전체 tsc --noEmit 실행. 타입 에러가 있으면 Claude에게 돌려준다(exit 2).
# 동작 조건: 프로젝트 루트에 tsconfig.json과 node_modules/.bin/tsc가 있을 때
# Next 프로젝트는 라우트 타입(.next/types)이 있어야 하므로 next typegen을 먼저 돌린다.
ROOT="$HOOK_PROJECT_DIR"
FILE="$HOOK_FILE_PATH"

case "$FILE" in
    *.ts|*.tsx) ;;
    *) exit 0 ;;
esac
[[ -f "$ROOT/tsconfig.json" ]] || exit 0
TSC="$ROOT/node_modules/.bin/tsc"
[[ -x "$TSC" ]] || exit 0

NEXT="$ROOT/node_modules/.bin/next"
if [[ -x "$NEXT" ]]; then
    (cd "$ROOT" && "$NEXT" typegen >/dev/null 2>&1)
fi

# 루트 tsconfig가 제외하는 optional/(템플릿 코드)은 자체 tsconfig로 따로 검사한다 (package.json type-check:optional)
PROJECT_ARGS=()
case "$FILE" in
    */optional/*|*\\optional\\*) [[ -f "$ROOT/optional/tsconfig.json" ]] && PROJECT_ARGS=(-p optional/tsconfig.json) ;;
esac

if OUT=$(cd "$ROOT" && "$TSC" "${PROJECT_ARGS[@]}" --noEmit --pretty false 2>&1); then
    exit 0
fi
COUNT=$(echo "$OUT" | grep -c 'error TS')
echo "[ts-check] 타입 에러 ${COUNT}건 ($(basename "$FILE") 저장 후 검사):" >&2
echo "$OUT" | grep 'error TS' | head -n 30 >&2
exit 2
