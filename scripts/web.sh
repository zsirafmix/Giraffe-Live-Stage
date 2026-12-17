#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf out/web
mkdir -p out/web out/web/data
cp -a assets/. out/web/
cp res/drawable/icon.png out/web/icon.png
cp release/*.apk release/SHA256SUMS out/web/
if [[ -f data/bands.json ]]; then cp data/bands.json out/web/data/bands.json; fi
touch out/web/.nojekyll
echo "out/web/index.html"
