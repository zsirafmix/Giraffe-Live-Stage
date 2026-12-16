#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf out/web
mkdir -p out/web
cp assets/* out/web/
cp res/drawable/icon.png out/web/icon.png
cp release/*.apk release/SHA256SUMS out/web/
touch out/web/.nojekyll
echo "out/web/index.html"
