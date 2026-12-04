#!/bin/bash
# Searches open and closed issues for each keyword and prints one line per match: #number STATE title
# Usage: find-duplicates.sh <keyword> [keyword...]   (screen codes, feature names, key nouns)
[ $# -gt 0 ] || { echo "Usage: find-duplicates.sh <keyword> [keyword...]" >&2; exit 1; }

for kw in "$@"; do
  gh issue list --state all --search "$kw in:title,body" --limit 20 \
    --json number,state,title --jq '.[] | "#\(.number) \(.state) \(.title)"'
done | sort -t' ' -k1,1 -u
