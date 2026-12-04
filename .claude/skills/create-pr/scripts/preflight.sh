#!/bin/bash
# Prints the facts create-pr needs before writing a PR, as key=value lines.
# Changes nothing except seeding the PR draft inside .git/. Requires git; gh is optional.

PROTECTED_BRANCHES="main master dev"
ORG_OWNER="itandsy"

if ! git rev-parse --git-dir >/dev/null 2>&1; then
  echo "error=not a git repository"
  exit 1
fi

branch=$(git branch --show-current)
echo "branch=${branch:-(detached HEAD)}"

protected=no
for b in $PROTECTED_BRANCHES; do
  [ "$branch" = "$b" ] && protected=yes
done
echo "protected=$protected"

origin_url=$(git remote get-url origin 2>/dev/null || true)
echo "origin_url=${origin_url:-(none)}"

# owner is the segment before the repo name in https://host/owner/repo(.git) or git@host:owner/repo(.git)
owner=$(printf '%s' "$origin_url" | sed -E 's#^(https?://[^/]+/|git@[^:]+:|ssh://[^/]+/)##; s#/.*$##')
echo "origin_owner=${owner:-(unknown)}"
if [ "$owner" = "$ORG_OWNER" ]; then echo "org_repo=yes"; else echo "org_repo=no"; fi

default_branch=$(git symbolic-ref --quiet --short refs/remotes/origin/HEAD 2>/dev/null | sed 's#^origin/##')
if [ -z "$default_branch" ] && command -v gh >/dev/null 2>&1; then
  default_branch=$(gh repo view --json defaultBranchRef -q .defaultBranchRef.name 2>/dev/null || true)
fi
echo "default_branch=${default_branch:-(unknown)}"

# Rule sources, in the priority order used by the skill (existing files only)
for f in \
  commitlint.config.js commitlint.config.cjs commitlint.config.mjs commitlint.config.ts \
  .github/pull_request_template.md .github/PULL_REQUEST_TEMPLATE.md \
  .github/PULL_REQUEST_TEMPLATE/ \
  .github/github_rules.md .github/workflows/github_rules.md CONTRIBUTING.md \
  CLAUDE.md AGENTS.md; do
  [ -e "$f" ] && echo "rule_source=$f"
done
for f in .claude/rules/*.md; do
  [ -e "$f" ] && echo "rule_source=$f"
done

uncommitted=$(git status --porcelain | wc -l | tr -d ' ')
echo "uncommitted_files=$uncommitted"

# Where the local PR draft goes: inside .git, so it can never be committed.
# Seed it with the body skeleton (project template first, convention template otherwise),
# HTML comments removed, so the agent only fills it in. An existing draft is never overwritten.
draft="$(git rev-parse --git-dir)/PR_DRAFT.md"
echo "draft_path=$draft"
if [ -f "$draft" ]; then
  echo "draft_seeded_from=(existing draft kept)"
else
  tpl=""
  for f in .github/pull_request_template.md .github/PULL_REQUEST_TEMPLATE.md; do
    [ -f "$f" ] && { tpl="$f"; break; }
  done
  if [ -z "$tpl" ] && [ -d .github/PULL_REQUEST_TEMPLATE ]; then
    echo "draft_seeded_from=(none: several templates in .github/PULL_REQUEST_TEMPLATE/, pick one)"
  else
    [ -z "$tpl" ] && tpl="$(cd "$(dirname "$0")/.." && pwd)/assets/pr-template.md"
    tr -d '\r' < "$tpl" | awk '
      /<!--/ { c = 1 }
      !c     { print }
      /-->/  { c = 0 }
    ' | cat -s > "$draft"
    echo "draft_seeded_from=$tpl"
  fi
fi

upstream=$(git rev-parse --abbrev-ref --symbolic-full-name '@{u}' 2>/dev/null || true)
if [ -z "$upstream" ]; then
  echo "pushed=no (no upstream)"
else
  ahead=$(git rev-list --count '@{u}..HEAD' 2>/dev/null || echo 0)
  if [ "$ahead" = "0" ]; then echo "pushed=yes"; else echo "pushed=no ($ahead commits ahead of $upstream)"; fi
fi

if command -v gh >/dev/null 2>&1; then
  if gh auth status >/dev/null 2>&1; then
    echo "gh=ready"
    existing=$(gh pr view --json url,state,baseRefName -q '"\(.url) (\(.state), base \(.baseRefName))"' 2>/dev/null || true)
    echo "existing_pr=${existing:-none}"
  else
    echo "gh=not authenticated"
  fi
else
  echo "gh=not installed"
fi
