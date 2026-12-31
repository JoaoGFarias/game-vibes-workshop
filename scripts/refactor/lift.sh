#!/usr/bin/env bash
# lift.sh <game folder> <src/file.js> <plan.txt>: lifts parts of a long function out (see cut.mjs and extract.mjs), then tidies, builds and
# runs the tests with coverage. Commits nothing.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
[[ -d $here/node_modules ]] || (cd "$here" && npm install --no-audit --no-fund --loglevel=error)
plan=$(realpath "$3")
cuts=$(mktemp)
trap 'rm -f "$cuts"' EXIT
cd "$1"
node "$here/cut.mjs" "$2" "$plan" > "$cuts"
node "$here/extract.mjs" . "$cuts"
bash scripts/tidy.sh
npm run --silent build
node "$here/unknown.mjs" . HEAD
npm run coverage
