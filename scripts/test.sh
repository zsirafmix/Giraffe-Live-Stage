#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/tools.sh
mkdir -p out/tests
java -jar "$ECJ" -1.8 -encoding UTF-8 -proc:none -d out/tests src/{Icy,Release}.java IcyTest.java ReleaseTest.java
for test in IcyTest ReleaseTest; do
 java -cp out/tests "hu.giraffeland.livestage.preview.$test"
done
for file in assets/*.js; do node --check "$file"; done
npm test
bash scripts/web.sh
node test-web.cjs
