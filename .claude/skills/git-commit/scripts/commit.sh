#!/bin/bash
# Commits exactly the given files with the message in a file.
# Usage: commit.sh <message-file> <file> [file...]
# Refuses: protected branches, `.`/`-A`-style arguments, sensitive files,
# and anything already staged that is not in the list (so nothing unintended slips in).
# Hooks run normally; on failure the script exits non-zero with the hook output.
# Prints COMMIT=<short hash> <subject> and deletes the message file on success.
set -e

PROTECTED_BRANCHES="main master dev"
SENSITIVE='(^|/)(\.env($|\.)|settings\.local\.json$|.*\.(pem|key|p12|keystore)$|id_(rsa|ed25519)|credentials)'
# Env templates with no secrets (tracked on purpose, e.g. `!.env.example` in .gitignore) are not sensitive.
ENV_TEMPLATE='(^|/)\.env\.(example|sample|template)$'

MSG="${1:?Usage: commit.sh <message-file> <file> [file...]}"
shift
[ $# -gt 0 ] || { echo "ERROR: name the files to commit" >&2; exit 1; }
[ -s "$MSG" ] || { echo "ERROR: message file is missing or empty: $MSG" >&2; exit 1; }

branch=$(git branch --show-current)
for b in $PROTECTED_BRANCHES; do
  [ "$branch" = "$b" ] && { echo "ERROR: refusing to commit on protected branch '$branch'" >&2; exit 1; }
done

for f in "$@"; do
  case "$f" in
    .|./|-A|--all|-u|*'*'*) echo "ERROR: name files explicitly; '$f' is not allowed" >&2; exit 1 ;;
  esac
  if printf '%s\n' "$f" | grep -Eq "$SENSITIVE" && ! printf '%s\n' "$f" | grep -Eq "$ENV_TEMPLATE"; then
    echo "ERROR: '$f' looks sensitive; it must not be committed" >&2; exit 1
  fi
done

# Anything staged beforehand that is not in the list would be committed too
extra=$(git diff --cached --name-only | grep -Fxv -f <(printf '%s\n' "$@") || true)
if [ -n "$extra" ]; then
  echo "ERROR: already staged but not in the list (unstage them or include them):" >&2
  printf '  %s\n' $extra >&2
  exit 1
fi

git add -- "$@"
git commit -q -F "$MSG"
rm -f "$MSG"
echo "COMMIT=$(git log -1 --format='%h %s')"
