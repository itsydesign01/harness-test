#!/bin/bash
# Prints the facts harness-cleanup needs, as key=value lines. Changes nothing. Requires git.
#
# review= lists every tracked file of the repo's own Claude setup: CLAUDE.md and AGENTS.md anywhere,
# and .claude/ minus the paths the harness syncs. The synced items come from references/synced-items.txt,
# which the harness sync writes into this skill: the repo's .github/harness.yml lists only overrides,
# and the defaults live in the harness repo.
# It does not guess which of them to delete; the agent judges by content.

PROTECTED_BRANCHES="main master dev"
ITEMS_FILE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/references/synced-items.txt"

git rev-parse --git-dir >/dev/null 2>&1 || { echo "error=not a git repository"; exit 1; }
cd "$(git rev-parse --show-toplevel)" || exit 1

branch=$(git branch --show-current)
echo "branch=${branch:-(detached HEAD)}"
protected=no
for b in $PROTECTED_BRANCHES; do
  [ "$branch" = "$b" ] && protected=yes
done
echo "protected=$protected"

# Items the harness sync sends to this repo, one id per line
items=""
if [ -f "$ITEMS_FILE" ]; then
  items=$(tr -d '\r' < "$ITEMS_FILE" | grep -vE '^[[:space:]]*(#|$)')
fi

# Where an item lands in this repo (same mapping as sync/build-config.mjs in the harness repo)
item_path() {
  case "$1" in
    skills/*)         echo ".claude/skills/${1#skills/}/" ;;
    rules/*)          echo ".claude/rules/harness/${1#rules/}.md" ;;
    hooks/dispatcher) echo ".claude/hooks/dispatcher/" ;;
    hooks/*)          echo ".claude/hooks/modules/${1#hooks/}/" ;;
    settings)         echo ".claude/settings.json" ;;
  esac
}

# Synced: an item turned on is already in the repo. This skill and settings.json do not count:
# the skill alone gives nothing to compare against, and settings.json may be the project's own.
synced=no
for i in $items; do
  case "$i" in skills/harness-cleanup|settings) continue ;; esac
  p=$(item_path "$i")
  [ -n "$p" ] && [ -n "$(git ls-files -- "$p" | head -n 1)" ] && { synced=yes; break; }
done
if [ "$synced" = yes ]; then
  echo "synced=yes"
elif [ ! -f "$ITEMS_FILE" ]; then
  echo "synced=no (references/synced-items.txt missing: this skill did not come from the harness sync; merge the latest harness sync PR)"
else
  echo "synced=no (no synced harness item is in the repo yet: merge the harness sync PR)"
fi
for i in $items; do echo "item_on=$i"; done

# Paths the harness owns in this repo. .claude/.harness-version is the retired sync version file;
# the harness sync deletes it, so it is not the owner's to classify.
owned=".claude/rules/harness/
.claude/.harness-version
.claude/settings.local.json"
settings_synced=no
for i in $items; do
  p=$(item_path "$i")
  [ -n "$p" ] && owned="$owned
$p"
  [ "$i" = settings ] && settings_synced=yes
done
echo "settings_synced=$settings_synced"

is_owned() {
  local f=$1 p
  while IFS= read -r p; do
    [ -z "$p" ] && continue
    case "$p" in
      */) case "$f" in "$p"*) return 0 ;; esac ;;
      *)  [ "$f" = "$p" ] && return 0 ;;
    esac
  done <<< "$owned"
  return 1
}

review=""
while IFS= read -r f; do
  [ -z "$f" ] && continue
  is_owned "$f" && continue
  review="$review$f
"
  echo "review=$f ($(wc -l < "$f" | tr -d ' ') lines)"
done < <(git ls-files -- .claude ':(glob)**/CLAUDE.md' ':(glob)**/AGENTS.md' | sort -u)
[ -z "$review" ] && echo "review=(none)"

# Hook files under review that a settings file the harness does not sync still registers
for s in .claude/settings.json .claude/settings.local.json; do
  [ -f "$s" ] || continue
  [ "$s" = .claude/settings.json ] && [ "$settings_synced" = yes ] && continue
  for h in $(tr -d '\r' < "$s" | grep -oE '\.claude/hooks/[A-Za-z0-9._/-]+' | sort -u); do
    printf '%s' "$review" | grep -Fxq "$h" && echo "wired=$h (in $s)"
  done
done

echo "uncommitted_files=$(git status --porcelain | wc -l | tr -d ' ')"

plan="$(git rev-parse --git-dir)/HARNESS_CLEANUP.md"
echo "plan_path=$plan"
[ -f "$plan" ] && echo "plan_existing=yes" || echo "plan_existing=no"
