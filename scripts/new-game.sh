#!/usr/bin/env bash
# Starts a game from the starter: new-game.sh <name> "<Title>". The name is lowercase letters, digits and dashes.
set -euo pipefail
name=${1:?name, such as gem-rush} title=${2:?title, such as "Gem Rush"} here=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd) to=${GAMES:-$HOME/Games/vibes}/$name
[[ $name =~ ^[a-z0-9][a-z0-9-]*$ ]] || { echo "The name may hold only lowercase letters, digits and dashes." >&2; exit 1; }
[[ $title != *[\'\"\\\<\&]* ]] || { echo "Leave quotes, < and & out of the title here, and put them in src/words.js by hand." >&2; exit 1; }
[[ -e $to ]] && { echo "$to is there already." >&2; exit 1; }
mkdir -p "$(dirname "$to")" && cp -r "$here/starter" "$to" && mv "$to/gitignore" "$to/.gitignore"
[[ -e $to/../three.min.js ]] || cp "${OMARCHY_PATH:-/usr/share/omarchy}/default/games/vibes/three.min.js" "$to/../"
grep -rl '__NAME__\|__TITLE__' "$to" | while read -r file; do NAME=$name TITLE=$title node -e 'const fs = require("fs"), f = process.argv[1]; fs.writeFileSync(f, fs.readFileSync(f, "utf8").replaceAll("__NAME__", process.env.NAME).replaceAll("__TITLE__", process.env.TITLE));' "$file"; done
cd "$to" && npm run --silent build && echo "$to is ready: npm test, then omarchy-games-vibes-launch $name"
