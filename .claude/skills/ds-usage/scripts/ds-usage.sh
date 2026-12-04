#!/bin/bash
# Runs ds-usage.mjs (design system component usage lookup). Usage and commands: see the header of ds-usage.mjs.
#
# Git Bash on Windows rewrites arguments that start with "/" into Windows paths when it starts
# node. Figma names such as "Input/Combo Box" must reach the script unchanged, so conversion is
# turned off; the script path itself is converted explicitly with cygpath.
export MSYS_NO_PATHCONV=1
export MSYS2_ARG_CONV_EXCL='*'

command -v node >/dev/null 2>&1 || { echo "node (18 or later) is required" >&2; exit 1; }

SCRIPT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/ds-usage.mjs"
command -v cygpath >/dev/null 2>&1 && SCRIPT="$(cygpath -w "$SCRIPT")"

exec node "$SCRIPT" "$@"
