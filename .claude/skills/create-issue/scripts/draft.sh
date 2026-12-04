#!/bin/bash
# Seeds a local issue draft (inside .git/, never committed) from an issue template.
# Usage: draft.sh <feature|bug|task|docs|path-to-template.md>
# Template choice: the project's .github/ISSUE_TEMPLATE/<name>.md first, the convention copy in assets/ otherwise.
# Prints draft_path, template, title_prefix, labels. Front matter and HTML comments are removed from the draft.
set -e

ARG="${1:?Usage: draft.sh <feature|bug|task|docs|path-to-template.md>}"
ASSETS="$(cd "$(dirname "$0")/.." && pwd)/assets"

case "$ARG" in
  feature) name=feature_request ;;
  bug)     name=bug_report ;;
  task)    name=task ;;
  docs)    name=documentation ;;
  *.md)    name="" ;;
  *) echo "ERROR: unknown type '$ARG' (feature|bug|task|docs or a template path)" >&2; exit 1 ;;
esac

if [ -z "$name" ]; then
  tpl="$ARG"
elif [ -f ".github/ISSUE_TEMPLATE/$name.md" ]; then
  tpl=".github/ISSUE_TEMPLATE/$name.md"
elif ls .github/ISSUE_TEMPLATE/*.md >/dev/null 2>&1; then
  # The project has its own templates but none with this name: let the agent pick one of them
  echo "ERROR: no .github/ISSUE_TEMPLATE/$name.md; the project's templates are:" >&2
  ls .github/ISSUE_TEMPLATE/*.md >&2
  echo "Pass one of them as the argument." >&2
  exit 2
else
  tpl="$ASSETS/$name.md"
fi
[ -f "$tpl" ] || { echo "ERROR: template not found: $tpl" >&2; exit 1; }

dir="$(git rev-parse --git-dir)"
i=1
while [ -e "$dir/ISSUE_DRAFT_$i.md" ]; do i=$((i + 1)); done
draft="$dir/ISSUE_DRAFT_$i.md"

body=$(tr -d '\r' < "$tpl")
front=$(printf '%s\n' "$body" | awk 'NR==1 && /^---$/ {f=1; next} f && /^---$/ {exit} f')
printf '%s\n' "$body" \
  | awk 'NR==1 && /^---$/ {f=1; next} f && /^---$/ {f=0; next} !f' \
  | awk '/<!--/ {c=1} !c {print} /-->/ {c=0}' \
  | cat -s > "$draft"

field() { printf '%s\n' "$front" | sed -n "s/^$1:[[:space:]]*//p" | sed -E 's/^"(.*)"$/\1/'; }
echo "draft_path=$draft"
echo "template=$tpl"
echo "title_prefix=$(field title)"
echo "labels=$(field labels)"
