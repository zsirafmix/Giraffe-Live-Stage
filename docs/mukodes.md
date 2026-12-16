# A program felépítése

[← Kezdőlap](../README.md)

A `hu.giraffeland.livestage.preview` csomag egyetlen Activityt indít. A minimum API 24, a cél API 34. A natív réteg Java nyelvű. A helyi WebView a `file:///android_asset/index.html` oldalt nyitja meg. A színpad 900 × 430 képpontos Canvas felület, a rajzelemeket a program állítja elő.

| Útvonal | Felelősség |
| --- | --- |
| AndroidManifest.xml | Verzió, engedélyek, fő Activity, telepítőnek szóló tartalomszolgáltató |
| res/drawable/icon.png | Indítóikon |
| src/Main.java | Életciklus, WebView, hangfókusz, MediaPlayer, Visualizer, kijelző, fájlválasztó |
| src/Icy.java | ICY blokk olvasása és a StreamTitle kinyerése |
| src/Release.java | Drive-mappa, fájlnevek felismerése, verziók összevetése |
| src/Updates.java | Hálózati ellenőrzés, párbeszédablak, letöltés, ellenőrzés, telepítési szándék |
| src/ApkProvider.java | A gyorsítótárazott APK átadása olvasási joggal egyetlen content URI-n |
| assets/index.html | Stílus, rádiólista, kezelők, felületi állapot és időzítés |
| assets/web.js | Webes böngészős futtatóréteg (`Native` híd pótlása Web Audio, HTMLAudioElement és Fullscreen API-val, ha nem Android WebView-ban fut) |
| assets/stations.js | Beépített állomások |
| assets/stage.js | Hangreakció, figurák, hangszerrajzolás, fények, közönség, fő képkockaciklus |
| assets/show.js | Kijelző, hosszú haj, trükkök, állatok, feldobott rajongó |
| catalog.py és rock-proba.txt | Katalógusgenerátor és egy korábbi hálózati próba nyers eredménye |
| build.sh és scripts/ | Fordítás, webes csomag (`scripts/web.sh`), függőség-ellenőrzés, tesztindítás |
| IcyTest.java, ReleaseTest.java, test.cjs, test-web.cjs | Két JVM-teszt és két Playwright-próba (Android-híd és böngészős webmód) |

## Lejátszás és események

A kezelőfelület `start` függvénye kiválasztja az adót, a `tune` megnyitja az első címet. A Native.stream a Java főszálára továbbít. A MediaPlayer aszinkron előkészítés után indul, majd a JavaScript a `state('playing')` eseményt kapja meg. A további állapotok a waiting, idle és error. Sikertelen betöltéskor a felület az adott adó következő címére lép. Leállításkor a lejátszó és az elemző felszabadul.

| JavaScriptből hívható művelet | Hatás |
| --- | --- |
| Native.stream(url), Native.end() | Internetes lejátszás indítása vagy megállítása |
| Native.file(), Native.drive() | Rendszerfájl-választó vagy külső Drive-nézet |
| Native.energy(), Native.low() | Hangerőcsúcs és alacsony frekvenciák becsült energiája |
| Native.allow(), Native.screen(bool) | Engedélykérés és fekvő vagy normál nézet |
| Native.update() | Kézi frissítéskeresés |

A Java oldal a state, sync, localSong, showList és songChanged függvényekkel jelez vissza. A program külső weboldalakat nem tölt be a JavaScript-híddal rendelkező WebView-ba. Új funkciónál tartsd meg ezt a határt.

## Hang, cím és animáció

A Visualizer legfeljebb 20 mintavételi eseményt kér másodpercenként. A hullámformából a legnagyobb kitérést, az FFT első néhány frekvenciájából energiát számít. A `pulse` figyelmen kívül hagyja a 240 ms-nál közelebb érkező csúcsokat. A legutóbbi legfeljebb hét időköz mediánja alapján kapcsol gyors módra, legalább négy mért időköz után. A belépési határ 450 ms, a kilépési határ 490 ms. Ez látványeffektushoz használt becslés. Az érzékelt ritmus eltérhet a tényleges zenei tempótól.

Az ICY-lekérdezés külön HTTP-kapcsolaton fut. Az alkalmazás legfeljebb három metaadatblokkot keres, legfeljebb 262 144 bájtos audio-intervallummal. Az elsődleges kódolás UTF-8, hibás karakter esetén Windows-1250. A következő lekérés sikeres címnél 20, hiányzó címnél 45 másodperc múlva indul. A régi lejátszóhoz tartozó válasz nem írhatja át az új adó kijelzőjét.

A `frame` képkockánként előbb a fényeket és a színpadot, majd a zenekart, a vendégeket, a közönséget és a kijelzőt rajzolja. Az állatok 20 elemű, ismétlés nélkül fogyó listából kerülnek elő. Az első átfutás 8–15 másodperc körül indul, a későbbiek közötti idő 19–46 másodperc. A feldobás első lehetősége 17–25 másodperc után van. A `fanCue` szabad időpontot keres, a `kickPose` a jelenet 1,55. másodpercénél a legerősebb. A következő lehetőség 35–75 másodperc múlva jön. A teljes képernyő 4000 ms-os időzítőjét az index.html schedule függvényében találod.

## A beépített állomások frissítése

A `stations.js` objektumaiban `n` a név, `t` a műfaji címke, `u` a sorrendbe tett streamcímek listája. Az `r` mező 2, ha a név alapján rockközeli az adó, 1, ha csak a címkék illenek, egyébként 0. A generátor név szerint egyesít és kiszűri az adott névhez tartozó ismétlődő URL-eket.

A következő lépés felülírja az állomáslistát. Tiszta Git-munkafán, külön ágon végezd.

```bash
curl -fL 'https://de1.api.radio-browser.info/json/stations/bycountrycodeexact/HU' -o HU.json
python3 catalog.py HU.json
node --check assets/stations.js
git diff --stat assets/stations.js
bash scripts/test.sh
```

Ellenőrizd, hogy a `Rock FM 103.9` alapértelmezett név továbbra is szerepel-e a listában. Ha eltűnt, frissítsd az index.html kezdőértékét. A rock-proba.txt fájlban a 200-as válasz csak a próba időpontjában kapott adatot jelzi. Az Android dekódolását és az adók mai elérhetőségét külön próbáld ki.
