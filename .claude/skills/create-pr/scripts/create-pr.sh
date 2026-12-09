#!/bin/bash
# Creates a PR for the current branch.
# Usage: create-pr.sh <title> <body-file> <base> [label] [assignee] [reviewer]
#   assignee: e.g. @me. reviewer: comma-separated logins or org/team. Pass "" to skip an earlier argument.
# Set DRY_RUN=1 to print what would run without pushing or creating anything.
set -e

USAGE="Usage: create-pr.sh <title> <body-file> <base> [label] [assignee] [reviewer]"
TITLE="${1:?$USAGE}"
BODY_FILE="${2:?$USAGE}"
BASE="${3:?$USAGE}"
LABEL="${4:-}"
ASSIGNEE="${5:-}"
REVIEWER="${6:-}"

PROTECTED_BRANCHES="main master dev"

if [ ! -f "$BODY_FILE" ]; then
  echo "ERROR: body file not found: $BODY_FILE" >&2
  exit 1
fi

if ! command -v gh >/dev/null 2>&1 || ! gh auth status >/dev/null 2>&1; then
  echo "ERROR: gh is not installed or not authenticated" >&2
  exit 1
fi

CURRENT=$(git branch --show-current)
if [ -z "$CURRENT" ]; then
  echo "ERROR: detached HEAD; check out a branch first" >&2
  exit 1
fi
for b in $PROTECTED_BRANCHES; do
  if [ "$CURRENT" = "$b" ]; then
    echo "ERROR: refusing to open a PR from protected branch '$CURRENT'" >&2
    exit 1
  fi
done
if [ "$CURRENT" = "$BASE" ]; then
  echo "ERROR: head and base are the same branch ('$BASE')" >&2
  exit 1
fi

# The base must exist on origin
if ! git ls-remote --exit-code --heads origin "$BASE" >/dev/null 2>&1; then
  echo "ERROR: base branch '$BASE' does not exist on origin" >&2
  exit 1
fi

# Do not open a second PR for the same branch
EXISTING=$(gh pr view "$CURRENT" --json url,state -q 'select(.state=="OPEN") | .url' 2>/dev/null || true)
if [ -n "$EXISTING" ]; then
  echo "ALREADY_EXISTS=$EXISTING"
  exit 0
fi

# A label that does not exist in the repo is dropped, never created.
# Repos often prefix labels with an emoji ("✨ feature"): without an exact match,
# use the single label whose name ends with " <label>".
if [ -n "$LABEL" ]; then
  LABELS=$(gh label list --limit 200 --json name -q '.[].name' 2>/dev/null || true)
  if [ -n "$LABELS" ] && ! printf '%s\n' "$LABELS" | grep -Fxq "$LABEL"; then
    MATCHES=$(printf '%s\n' "$LABELS" | awk -v l=" $LABEL" 'length($0) > length(l) && substr($0, length($0) - length(l) + 1) == l')
    if [ -n "$MATCHES" ] && [ "$(printf '%s\n' "$MATCHES" | wc -l)" -eq 1 ]; then
      LABEL="$MATCHES"
    else
      echo "WARNING: label '$LABEL' does not exist in this repository; creating the PR without it" >&2
      LABEL=""
    fi
  fi
fi

echo "title=$TITLE"
echo "head=$CURRENT"
echo "base=$BASE"
echo "label=${LABEL:-(none)}"
echo "assignee=${ASSIGNEE:-(none)}"
echo "reviewer=${REVIEWER:-(none)}"

if [ "${DRY_RUN:-0}" = "1" ]; then
  echo "DRY_RUN: would push '$CURRENT' and run gh pr create"
  exit 0
fi

# Push (never force). Sets upstream on first push.
git push -u origin "$CURRENT" >&2

BASE_ARGS=(pr create --title "$TITLE" --body-file "$BODY_FILE" --base "$BASE" --head "$CURRENT")
[ -n "$ASSIGNEE" ] && BASE_ARGS+=(--assignee "$ASSIGNEE")
[ -n "$REVIEWER" ] && BASE_ARGS+=(--reviewer "$REVIEWER")
ARGS=("${BASE_ARGS[@]}")
[ -n "$LABEL" ] && ARGS+=(--label "$LABEL")

if ! URL=$(gh "${ARGS[@]}"); then
  if [ -n "$LABEL" ]; then
    echo "WARNING: PR creation failed with label '$LABEL'; retrying without it" >&2
    URL=$(gh "${BASE_ARGS[@]}")
  else
    exit 1
  fi
fi

echo "PR_URL=$URL"
