#!/bin/bash
# Creates an issue assigned to the caller, then adds it to a project board in the entry status.
# Usage: create-issue.sh <title> <body-file> [labels] [board-number] [status]
#   labels: comma-separated; labels missing in the repo are dropped, never created
#   board-number: omit to skip the board step
#   status: Status option name; defaults to the board's first Status option
# Set DRY_RUN=1 to print what would run without creating anything.
# Prints ISSUE_URL=, ISSUE_NUMBER=, BOARD_STATUS=. The issue is kept even if the board step fails.
set -e

TITLE="${1:?Usage: create-issue.sh <title> <body-file> [labels] [board-number] [status]}"
BODY_FILE="${2:?Usage: create-issue.sh <title> <body-file> [labels] [board-number] [status]}"
LABELS_IN="${3:-}"
BOARD="${4:-}"
STATUS="${5:-}"

[ -f "$BODY_FILE" ] || { echo "ERROR: body file not found: $BODY_FILE" >&2; exit 1; }
gh auth status >/dev/null 2>&1 || { echo "ERROR: gh is not authenticated" >&2; exit 1; }

OWNER=$(gh repo view --json owner -q .owner.login)

# Keep only labels that exist
ARGS=(issue create --title "$TITLE" --body-file "$BODY_FILE" --assignee "@me")
KEPT=""
if [ -n "$LABELS_IN" ]; then
  EXISTING=$(gh label list --limit 300 --json name -q '.[].name')
  IFS=',' read -ra WANT <<< "$LABELS_IN"
  for l in "${WANT[@]}"; do
    l=$(printf '%s' "$l" | sed -E 's/^[[:space:]]+|[[:space:]]+$//g')
    [ -z "$l" ] && continue
    if printf '%s\n' "$EXISTING" | grep -Fxq "$l"; then
      ARGS+=(--label "$l"); KEPT="$KEPT${KEPT:+,}$l"
    else
      echo "WARNING: label '$l' does not exist; dropped" >&2
    fi
  done
fi

echo "title=$TITLE"
echo "labels=${KEPT:-(none)}"
echo "board=${BOARD:-(skip)}"
if [ "${DRY_RUN:-0}" = "1" ]; then
  echo "DRY_RUN: would run gh ${ARGS[*]}"
  exit 0
fi

URL=$(gh "${ARGS[@]}")
echo "ISSUE_URL=$URL"
echo "ISSUE_NUMBER=${URL##*/}"

[ -z "$BOARD" ] && { echo "BOARD_STATUS=(skipped)"; exit 0; }

set +e
ITEM_ID=$(gh project item-add "$BOARD" --owner "$OWNER" --url "$URL" --format json -q .id)
if [ -z "$ITEM_ID" ]; then
  echo "BOARD_STATUS=(failed to add to board $BOARD)"
  exit 0
fi
PROJECT_ID=$(gh project view "$BOARD" --owner "$OWNER" --format json -q .id)
FIELD_ID=$(gh project field-list "$BOARD" --owner "$OWNER" --format json -q '.fields[] | select(.name=="Status") | .id')
if [ -z "$STATUS" ]; then
  STATUS=$(gh project field-list "$BOARD" --owner "$OWNER" --format json -q '.fields[] | select(.name=="Status") | .options[0].name')
fi
OPTION_ID=$(gh project field-list "$BOARD" --owner "$OWNER" --format json \
  -q ".fields[] | select(.name==\"Status\") | .options[] | select(.name==\"$STATUS\") | .id")
if [ -n "$FIELD_ID" ] && [ -n "$OPTION_ID" ] && \
   gh project item-edit --id "$ITEM_ID" --project-id "$PROJECT_ID" --field-id "$FIELD_ID" --single-select-option-id "$OPTION_ID" >/dev/null; then
  echo "BOARD_STATUS=$STATUS"
else
  echo "BOARD_STATUS=(added to board $BOARD, status not set)"
fi
