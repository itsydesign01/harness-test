#!/bin/bash
# Prints the facts git-commit needs as key=value lines. Read-only. Requires git.

PROTECTED_BRANCHES="main master dev"
ORG_OWNER="itandsy"
SENSITIVE='(^|/)(\.env($|\.)|settings\.local\.json$|.*\.(pem|key|p12|keystore)$|id_(rsa|ed25519)|credentials)'
# Env templates with no secrets (tracked on purpose, e.g. `!.env.example` in .gitignore) are not sensitive.
ENV_TEMPLATE='(^|/)\.env\.(example|sample|template)$'

if ! git rev-parse --git-dir >/dev/null 2>&1; then
  echo "error=not a git repository"
  exit 1
fi

branch=$(git branch --show-current)
echo "branch=${branch:-(detached HEAD)}"
protected=no
for b in $PROTECTED_BRANCHES; do [ "$branch" = "$b" ] && protected=yes; done
echo "protected=$protected"

origin_url=$(git remote get-url origin 2>/dev/null || true)
owner=$(printf '%s' "$origin_url" | sed -E 's#^(https?://[^/]+/|git@[^:]+:|ssh://[^/]+/)##; s#/.*$##')
if [ "$owner" = "$ORG_OWNER" ]; then echo "org_repo=yes"; else echo "org_repo=no"; fi

# Issue number from the branch name's trailing -<number>
issue=$(printf '%s' "$branch" | sed -nE 's/.*-([0-9]+)$/\1/p')
echo "issue_from_branch=${issue:-(none)}"

# Rule sources that exist, highest priority first
for f in commitlint.config.js commitlint.config.cjs commitlint.config.mjs commitlint.config.ts \
         .commitlintrc .commitlintrc.json .commitlintrc.js .commitlintrc.cjs .commitlintrc.yml .husky/commit-msg \
         .github/github_rules.md .github/workflows/github_rules.md CONTRIBUTING.md CLAUDE.md AGENTS.md; do
  [ -e "$f" ] && echo "rule_source=$f"
done
[ -f package.json ] && grep -q '"commitlint"' package.json && echo "rule_source=package.json#commitlint"
for f in .claude/rules/*.md; do [ -e "$f" ] && echo "rule_source=$f"; done

# Working tree, one line per file
git diff --cached --name-only | sed 's/^/staged=/'
git diff --name-only | sed 's/^/unstaged=/'
git ls-files --others --exclude-standard | sed 's/^/untracked=/'

# Files that must not be committed
{ git diff --cached --name-only; git diff --name-only; git ls-files --others --exclude-standard; } \
  | sort -u | grep -E "$SENSITIVE" | grep -Ev "$ENV_TEMPLATE" | sed 's/^/exclude=/'

# Where to write the message: inside .git/, per worktree, so it is never committed or shared
echo "msg_path=$(git rev-parse --git-dir)/COMMIT_MSG_DRAFT"

# Recent subjects, to see the style actually used
git log --format='recent=%s' -5 2>/dev/null
