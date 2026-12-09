#!/bin/bash
# PostToolUse 디스패처 — modules/*/postToolUse.sh를 이름순으로 모두 실행한다.
#
# - 훅 입력(JSON)은 node로 한 번만 파싱해 환경 변수로 모듈에 넘긴다 (jq 의존 없음).
#     HOOK_TOOL_NAME    Edit / Write
#     HOOK_FILE_PATH    편집한 파일 경로
#     HOOK_PROJECT_DIR  프로젝트 루트 (CLAUDE_PROJECT_DIR, 없으면 입력의 cwd)
#   원본 JSON도 각 모듈의 stdin으로 그대로 넘긴다.
# - 모듈 하나가 exit 2를 내도 나머지 모듈은 계속 실행하고, 끝난 뒤 exit 2로 끝낸다.
#   PostToolUse에서 exit 2면 stderr가 Claude에게 전달되어 Claude가 직접 고친다.
INPUT=$(cat)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MODULES_DIR="$SCRIPT_DIR/../modules"

[[ -d "$MODULES_DIR" ]] || exit 0
command -v node >/dev/null 2>&1 || exit 0

PARSED=$(printf '%s' "$INPUT" | node -e '
let s = "";
process.stdin.on("data", (c) => (s += c)).on("end", () => {
  try {
    const d = JSON.parse(s);
    console.log([d.tool_name || "", d.tool_input?.file_path || "", d.cwd || ""].join("\n"));
  } catch {}
});') || exit 0
{ read -r HOOK_TOOL_NAME; read -r HOOK_FILE_PATH; read -r HOOK_CWD; } <<< "$PARSED"
[[ -n "$HOOK_FILE_PATH" ]] || exit 0

HOOK_PROJECT_DIR="${CLAUDE_PROJECT_DIR:-$HOOK_CWD}"
[[ -n "$HOOK_PROJECT_DIR" ]] || exit 0
# Windows(Git Bash)에서는 C:\... 경로를 /c/... 로 바꿔 bash 파일 검사가 확실히 동작하게 한다
if command -v cygpath >/dev/null 2>&1; then
    HOOK_PROJECT_DIR=$(cygpath -u "$HOOK_PROJECT_DIR")
fi
export HOOK_TOOL_NAME HOOK_FILE_PATH HOOK_PROJECT_DIR

status=0
for hook in "$MODULES_DIR"/*/postToolUse.sh; do
    [[ -f "$hook" ]] || continue
    # 깨진 모듈이 조용히 통과하지 않게 구문부터 확인한다
    if ! SYNTAX=$(bash -n "$hook" 2>&1); then
        echo "[dispatcher] 훅 모듈 구문 오류로 검사를 건너뜀: $hook" >&2
        echo "$SYNTAX" | head -n 5 >&2
        status=2
        continue
    fi
    printf '%s' "$INPUT" | bash "$hook"
    [[ $? -eq 2 ]] && status=2
done

exit $status
