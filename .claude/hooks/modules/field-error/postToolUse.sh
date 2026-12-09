#!/bin/bash
# field-error — 같은 필드에 DS `negative`와 `FieldErrorText`를 함께 쓰면 Claude에게 돌려준다(exit 2).
# TextField·TextBox·ComboBox는 negative로 오류 문구를 직접 렌더하므로 FieldErrorText를 더하면 문구가 두 번 나온다.
# 규칙: .claude/rules/design-system.md "Field errors"
# 동작 조건: .tsx 파일이고 package.json에 @itandsy/design-system이 있을 때
ROOT="$HOOK_PROJECT_DIR"
FILE="$HOOK_FILE_PATH"

case "$FILE" in
    *.tsx) ;;
    *) exit 0 ;;
esac
grep -q '"@itandsy/design-system"' "$ROOT/package.json" 2>/dev/null || exit 0
[[ -f "$FILE" ]] || exit 0

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CONFLICTS=$(node "$DIR/check.mjs" "$FILE" 2>/dev/null) || exit 0
[[ -n "$CONFLICTS" ]] || exit 0

echo "[field-error] $(basename "$FILE") — 한 필드에 DS \`negative\`와 \`FieldErrorText\`를 함께 썼습니다(오류 문구가 두 번 나옵니다):" >&2
echo "$CONFLICTS" | sed 's/^/  - /' >&2
echo "negative를 쓰는 입력(TextField·TextBox·ComboBox)에서는 FieldErrorText를 지우세요. FieldErrorText는 SelectBox·CheckBox·Radio·Switch·커스텀 필드용입니다." >&2
exit 2
