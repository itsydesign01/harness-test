#!/bin/bash
# Runs api-spec.mjs (Scalar/OpenAPI lookup). Usage and commands: see the header of api-spec.mjs.
#
# Git Bash on Windows rewrites arguments that start with "/" (e.g. /users/{id}) into Windows paths
# (C:/Program Files/Git/users/{id}) when it starts a native program such as node.
# Conversion is turned off so API paths reach the script unchanged; the script path itself is
# converted explicitly with cygpath for the same reason.
export MSYS_NO_PATHCONV=1
export MSYS2_ARG_CONV_EXCL='*'

command -v node >/dev/null 2>&1 || { echo "node (18 or later) is required" >&2; exit 1; }

SCRIPT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/api-spec.mjs"
command -v cygpath >/dev/null 2>&1 && SCRIPT="$(cygpath -w "$SCRIPT")"

exec node "$SCRIPT" "$@"
