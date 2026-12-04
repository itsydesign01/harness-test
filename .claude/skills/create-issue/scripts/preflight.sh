#!/bin/bash
# Prints the facts create-issue needs as key=value lines. Read-only. Requires git and gh.

ORG_OWNER="itandsy"

if ! git rev-parse --git-dir >/dev/null 2>&1; then
  echo "error=not a git repository"
  exit 1
fi

origin_url=$(git remote get-url origin 2>/dev/null || true)
owner=$(printf '%s' "$origin_url" | sed -E 's#^(https?://[^/]+/|git@[^:]+:|ssh://[^/]+/)##; s#/.*$##')
repo=$(printf '%s' "$origin_url" | sed -E 's#\.git$##; s#^.*/##')
echo "owner=${owner:-(unknown)}"
echo "repo=${repo:-(unknown)}"
if [ "$owner" = "$ORG_OWNER" ]; then echo "org_repo=yes"; else echo "org_repo=no"; fi

# Issue templates: the project's own come first; the convention set in assets/ is the fallback
found=no
for f in .github/ISSUE_TEMPLATE/*.md; do
  [ -e "$f" ] && { echo "project_template=$f"; found=yes; }
done
[ "$found" = no ] && echo "project_template=(none: convention templates in assets/ apply)"

if ! command -v gh >/dev/null 2>&1 || ! gh auth status >/dev/null 2>&1; then
  echo "gh=not ready"
  exit 0
fi
echo "gh=ready"

if gh auth status 2>&1 | grep -i 'token scopes' | grep -q "'project'"; then
  echo "project_scope=yes"
else
  echo "project_scope=no (run: gh auth refresh -h github.com -s project)"
  exit 0
fi

# Boards linked to this repo
boards=$(gh api graphql -f query='query($o:String!,$r:String!){repository(owner:$o,name:$r){projectsV2(first:10){nodes{number title closed}}}}' \
  -f o="$owner" -f r="$repo" --jq '.data.repository.projectsV2.nodes[] | select(.closed|not) | "\(.number) \(.title)"' 2>/dev/null)
if [ -z "$boards" ]; then
  echo "board=(none linked)"
else
  printf '%s\n' "$boards" | sed 's/^/board=/'
  if [ "$(printf '%s\n' "$boards" | wc -l)" -eq 1 ]; then
    n=${boards%% *}
    echo "board_default=$n"
    status=$(gh project field-list "$n" --owner "$owner" --format json \
      --jq '.fields[] | select(.name=="Status") | .options[0].name' 2>/dev/null)
    echo "entry_status_default=${status:-(no Status field)}"
  fi
fi
