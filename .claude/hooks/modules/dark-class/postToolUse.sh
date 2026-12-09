#!/bin/bash
# dark-class — JS/TS 파일의 클래스에 `dark:`가 있으면 Claude에게 돌려준다(exit 2).
# 새 디자인 시스템(@itandsy/design-system)은 dark variant를 정의하지 않아 `dark:`가 앱 테마(data-theme)가 아니라
# OS 설정(prefers-color-scheme)을 따른다. 테마 전환은 시맨틱 토큰이 맡는다.
# 동작 조건: package.json에 @itandsy/design-system이 있을 때 (구 라이브러리만 쓰는 프로젝트는 `dark:`를 지원하므로 건너뛴다)
ROOT="$HOOK_PROJECT_DIR"
FILE="$HOOK_FILE_PATH"

case "$FILE" in
    *.js|*.jsx|*.ts|*.tsx|*.mjs|*.cjs) ;;
    *) exit 0 ;;
esac
grep -q '"@itandsy/design-system"' "$ROOT/package.json" 2>/dev/null || exit 0
[[ -f "$FILE" ]] || exit 0

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LINES=$(node "$DIR/check.mjs" "$FILE" 2>/dev/null) || exit 0
[[ -n "$LINES" ]] || exit 0

echo "[dark-class] $(basename "$FILE") — \`dark:\` 클래스를 지우세요 (줄: $(echo $LINES | tr ' ' ',')). 새 디자인 시스템에서 \`dark:\`는 앱 테마가 아니라 OS 설정을 따릅니다. 다크 모드는 시맨틱 토큰이 전환합니다." >&2
exit 2
