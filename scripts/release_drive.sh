#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

ENV_FILE="${XDG_DATA_HOME:-$HOME/.local/share}/giraffe-live-stage/release.env"
if [[ -f "$ENV_FILE" ]]; then
 set -a
 # shellcheck source=/dev/null
 source "$ENV_FILE"
 set +a
fi

export GLS_KEYSTORE="${GLS_KEYSTORE:-${XDG_DATA_HOME:-$HOME/.local/share}/giraffe-live-stage/release.jks}"
export GLS_ALIAS="${GLS_ALIAS:-giraffe-release}"
: "${GLS_STORE_PASS:?Missing GLS_STORE_PASS (export it or set it in $ENV_FILE)}"
export GLS_KEY_PASS="${GLS_KEY_PASS:-$GLS_STORE_PASS}"

if [[ -z "${CHROME:-}" && -x /usr/bin/google-chrome ]]; then
  export CHROME=/usr/bin/google-chrome
fi

EXPECTED_SHA="1db81a5522114d5c0eed3c72cff02741e94ac0789eb59cd2dacf7b8a70decdc6"
FOLDER_ID="1KrjDb_JHh0TMeqa_91IJ4MFf9-EF9jJM"

version=$(sed -n 's/.*android:versionName="\([^"]*\)".*/\1/p' AndroidManifest.xml)
apk_name="Giraffe-Live-Stage-$version.apk"

bash scripts/test.sh
bash build.sh

cert_sha=$("$HOME/Android/Sdk/build-tools/34.0.0/apksigner" verify --verbose --print-certs "out/$apk_name" | sed -n 's/.*certificate SHA-256 digest: //p' | head -n1)
if [[ "$cert_sha" != "$EXPECTED_SHA" ]]; then
 echo "Certificate SHA-256 mismatch: got $cert_sha, expected $EXPECTED_SHA" >&2
 exit 1
fi

cp "out/$apk_name" "release/$apk_name"
(cd release && sha256sum *.apk > SHA256SUMS && sha256sum -c SHA256SUMS)

echo "Uploading release/$apk_name to Google Drive folder $FOLDER_ID..."
existing_id=$(AGY_ACCOUNT=jehudicska@gmail.com gdrive readonly search --parent-id "$FOLDER_ID" --name-exact "$apk_name" --json 2>/dev/null | python3 -c "import sys,json; raw=sys.stdin.read().strip(); d=json.loads(raw) if raw else []; items=d if isinstance(d,list) else d.get('files',[]); print(items[0]['id'] if items else '')")
if [[ -n "$existing_id" ]]; then
 AGY_ACCOUNT=jehudicska@gmail.com gdrive mutate update "$existing_id" "release/$apk_name"
else
 AGY_ACCOUNT=jehudicska@gmail.com gdrive mutate upload "release/$apk_name" --parent "$FOLDER_ID"
fi
echo "Done: release/$apk_name synced to Drive."
