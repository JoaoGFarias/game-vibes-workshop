#!/usr/bin/env bash
# names.sh <game folder> <names.txt>: better names (see rename.mjs), then tidies, builds and runs the tests with coverage. Commits nothing.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
[[ -d $here/node_modules ]] || (cd "$here" && npm install --no-audit --no-fund --loglevel=error)
node "$here/rename.mjs" "$1" "$2"
cd "$1"
bash scripts/tidy.sh
npm run --silent build
npm run coverage
