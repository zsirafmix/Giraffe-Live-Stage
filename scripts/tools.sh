#!/usr/bin/env bash
set -euo pipefail
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}}"
B="${B:-$SDK/build-tools/34.0.0}"
A="${A:-$SDK/platforms/android-34/android.jar}"
ECJ="${ECJ:-$PWD/.tools/ecj.jar}"
if [[ ! -f "$ECJ" ]]; then
  mkdir -p "$(dirname "$ECJ")"
  curl -fsSL --retry 2 https://repo.maven.apache.org/maven2/org/eclipse/jdt/ecj/3.37.0/ecj-3.37.0.jar -o "$ECJ.part"
  mv "$ECJ.part" "$ECJ"
fi
echo "cde026ff966b48b5e5f148b6f041ceff3cf4f85cf75155f4ec0f40e4ee14b545  $ECJ" | sha256sum -c -
