#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
source scripts/tools.sh
[[ -f "$A" && -x "$B/aapt" && -x "$B/d8" && -x "$B/apksigner" ]] || {
 echo 'Hiányzik az Android SDK. Lásd docs/fejlesztes.md.' >&2; exit 1; }
version=$(sed -n 's/.*android:versionName="\([^"]*\)".*/\1/p' AndroidManifest.xml)
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
grep -Fq "Frissítés keresése · v$version<" assets/index.html || { echo 'Eltérő felületi verzió';exit 1; }
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p out "$work/classes" "$work/apk_assets"
cp -a assets/. "$work/apk_assets/"
rm -rf "$work/apk_assets/bands" "$work/apk_assets/instruments"
rm -f "$work/apk_assets/bands-index.json"
"$B/aapt" package -f -M AndroidManifest.xml -I "$A" -A "$work/apk_assets" -S res -F "$work/raw.apk"
java -jar "$ECJ" -1.8 -encoding UTF-8 -proc:none -bootclasspath "$A:$B/core-lambda-stubs.jar" -d "$work/classes" src/*.java
"$B/d8" --min-api 24 --lib "$A" --output "$work" "$work"/classes/hu/giraffeland/livestage/preview/*.class
(cd "$work"; zip -q raw.apk classes.dex)
"$B/zipalign" -f -p 4 "$work/raw.apk" "$work/aligned.apk"
if [[ -z "${GLS_KEYSTORE:-}" ]]; then
  GLS_KEYSTORE="${XDG_DATA_HOME:-$HOME/.local/share}/giraffe-live-stage/dev.jks"
  mkdir -p "$(dirname "$GLS_KEYSTORE")"
  export GLS_STORE_PASS=android GLS_KEY_PASS=android
  if [[ ! -f "$GLS_KEYSTORE" ]]; then
    keytool -genkeypair -keystore "$GLS_KEYSTORE" -alias local -storepass:env GLS_STORE_PASS -keypass:env GLS_KEY_PASS -keyalg RSA -keysize 2048 -validity 3650 -dname CN=GiraffeLocal
  fi
  name="Giraffe-Live-Stage-$version-local.apk"
else
  : "${GLS_STORE_PASS:?Missing GLS_STORE_PASS}"
  export GLS_KEY_PASS="${GLS_KEY_PASS:-$GLS_STORE_PASS}"
  name="Giraffe-Live-Stage-$version.apk"
fi
args=()
if [[ -n "${GLS_ALIAS:-}" ]]; then args+=(--ks-key-alias "$GLS_ALIAS"); fi
"$B/apksigner" sign --ks "$GLS_KEYSTORE" "${args[@]}" --ks-pass env:GLS_STORE_PASS --key-pass env:GLS_KEY_PASS --v4-signing-enabled false --out "$work/$name" "$work/aligned.apk"
"$B/apksigner" verify --verbose --print-certs "$work/$name"
mv "$work/$name" out/
echo "out/$name"
