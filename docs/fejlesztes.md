# Fordítás és helyi fejlesztés

[← Kezdőlap](../README.md)

## Szükséges eszközök

Linux x86-64, Bash, Java 21 a keytool eszközzel, Android SDK Platform 34, Build Tools 34.0.0, zip, unzip, curl és sha256sum szükséges a fordításhoz. A böngészős teszt Node.js 22 vagy 24 és npm használatára készült. A katalógusfrissítéshez Python 3 kell. A projekt közvetlenül az SDK parancssori eszközeivel fordul, Gradle-projektfájlokat nem tartalmaz.

Kubuntu alatt az alapeszközök telepíthetők az alábbi paranccsal, ha a disztribúció tárolójában elérhető a Java 21.

```bash
sudo apt update
sudo apt install openjdk-21-jdk curl zip unzip git python3
```

Android Studio SDK Managerben telepítsd az Android 34 platformot és a 34.0.0 Build Tools csomagot. Ha már van SDK Command-line Tools telepítésed, használhatod az alábbi parancsokat is.

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
"$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" "platforms;android-34" "build-tools;34.0.0" "platform-tools"
java -version
node -v
npm -v
bash build.sh
```

Az SDK helyét az `ANDROID_HOME`, majd az `ANDROID_SDK_ROOT` változó adja meg. Egyedi telepítésnél `A` az android.jar teljes elérési útja, `B` a Build Tools könyvtár. Mindkettő abszolút útvonal legyen.

## Mi történik fordításkor?

1. A `scripts/tools.sh` a Maven Centralról letölti az Eclipse ECJ 3.37.0 fordítót a `.tools/ecj.jar` útvonalra, majd SHA-256-tal ellenőrzi. Offline használathoz a megfelelő fájl helye az `ECJ` környezeti változóval adható meg.
2. A `build.sh` ellenőrzi a manifest és a felület verziószámát. Az aapt csomagolja a manifestet, az ikont és az assets könyvtárat.
3. Az ECJ Java 8 célra fordít. A D8 a lefordított osztályokat egy classes.dex fájlba alakítja az Android API 24-es minimumával.
4. A zipalign igazít, az apksigner aláír és ellenőriz. Az átmeneti könyvtár a futás végén törlődik. A kész APK az `out/` könyvtárban marad.

## Aláírás

Alapbeállításban a tesztkulcs a `$HOME/.local/share/giraffe-live-stage/dev.jks` fájlba kerül. Beállított `XDG_DATA_HOME` esetén annak könyvtára az alap. A helyi kulcs szabványos tesztjelszava a kódban látható, ezért nyilvános kiadásra alkalmatlan. A kimenet `out/Giraffe-Live-Stage-0.1.3-local.apk`.

Saját, már létező kulcs használatához az alábbiakat interaktív Bash terminálban futtasd. A kulcsot tartsd a tárolón kívül. A példában a kulcs és a tároló jelszava azonos. Külön jelszónál ugyanilyen módon állítsd be és exportáld a `GLS_KEY_PASS` változót.

```bash
export GLS_KEYSTORE="$HOME/private/giraffe-release.jks"
export GLS_ALIAS="release"
read -rsp 'Tároló jelszava: ' GLS_STORE_PASS
echo
export GLS_STORE_PASS
bash build.sh
unset GLS_STORE_PASS GLS_KEY_PASS GLS_ALIAS GLS_KEYSTORE
```

A saját kulcs a `-local` utótag nélküli kimenetet hozza létre. Azonos fájlnév mellett is eltérhet az aláírás. A 0.1.3 tesztkiadás frissítéséhez az eredeti privát kulcs szükséges. A nyilvános tanúsítványból a privát kulcs nem állítható elő. Az eredeti kulcs hiányában az új aláírású kiadásnak külön telepítés kell.

## Tesztek

```bash
npm ci
npx playwright install --with-deps chromium
bash scripts/test.sh
```

Meglévő Chromium bináris is használható, például `CHROME=/usr/bin/chromium bash scripts/test.sh`. A teszt képernyőképei az `out/live.png` és az `out/kick.png` fájlokba kerülnek. A Playwright teszt csak a csomag helyi HTML-fájlját nyitja meg. A tesztben alkalmazott Chromium-beállításokat ne használd általános böngészésre.

Ha az SDK hiányzik, ellenőrizd az `A` és `B` elérési útvonalát. ECJ ellenőrzőösszeg-hibánál vizsgáld meg a letöltést, majd szerezd be újra a megadott verziót. A fordító elavult Android API-kra figyelmeztethet, lásd az [ellenőrzési jegyzőkönyvet](teszteles.md).
