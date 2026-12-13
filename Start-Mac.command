#!/bin/bash
cd "$(dirname "$0")" || exit 1
open -a "Visual Studio Code" SnowLetter.code-workspace
if node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" 2>/dev/null; then
  if [[ -x node_modules/.bin/vite ]] || npm ci --no-audit --no-fund; then
    npm run dev && exit 0
  fi
fi
open Preview.html
