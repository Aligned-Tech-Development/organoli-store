#!/usr/bin/env bash
# Builds the store for the cPanel host and packs it into one archive to upload.
#   bash scripts/pack-cpanel.sh [path/to/.env.production]
# Output: ../organoli-cpanel.tar.gz (outside the repo). Upload it to ~/ and run
#   mkdir -p ~/organoli-app && tar -xzf organoli-cpanel.tar.gz -C ~/organoli-app
set -euo pipefail
cd "$(dirname "$0")/.."

ENV_FILE="${1:-../.env.production}"
[ -f "$ENV_FILE" ] || { echo "Missing $ENV_FILE"; exit 1; }

# Live values must win over .env.local (dev keys): Next never overrides variables already in the
# environment, and NEXT_PUBLIC_* are baked into the browser code at build time.
set -a; . "$ENV_FILE"; set +a
export NODE_ENV=production

rm -rf .next
npm run build

OUT=.next/standalone
cp -r public "$OUT/"
cp -r .next/static "$OUT/.next/"
# Passenger looks for app.js by default; cPanel's startup file is set to server.js, this is a fallback.
cp "$OUT/server.js" "$OUT/app.js"
# Windows-built native image library is useless on Linux; it is installed on the server instead.
# A Linux build (GitHub Actions) already has the right one, so it ships as is.
if [ "$(uname -s)" != "Linux" ]; then
  rm -rf "$OUT/node_modules/@img" "$OUT/node_modules/sharp"
fi
# Never ship secrets in the archive — they go in cPanel's environment variables.
rm -f "$OUT"/.env*

# -h follows links so Windows junctions in node_modules become real files.
tar -chzf ../organoli-cpanel.tar.gz -C "$OUT" .
ls -lh ../organoli-cpanel.tar.gz
