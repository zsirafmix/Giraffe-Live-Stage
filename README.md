# Giraffe Live Stage

**Android • 0.1.3 • magyar felület • tesztkiadás**

Válassz rádiót vagy helyi zenét, és négy másodperc múlva indul a rajzolt koncert. Az énekes és a gitárosok a ritmusra mozognak, a színpadon húszféle állat bukkanhat fel. Néha a közönség egy rajongót is feldob.

![Koncert a zsiráffal, szimulált dalcímmel](docs/images/live.png)

## Telepítés

Nyisd meg a [telepítőt](release/Giraffe-Live-Stage-0.1.3.apk), majd GitHubon válaszd a **Download raw file** lehetőséget. A letöltött APK-t Androidon nyisd meg. Android 7 vagy újabb rendszer és naprakész Android System WebView szükséges. A [fájl ellenőrzőösszege](release/SHA256SUMS) a csomagban is megtalálható.

A katalógus 350 állomást és 409 streamcímet tartalmaz. A Rock fülön 23 találat van. Az egyes adók elérhetősége idővel változhat.

## Dokumentáció

| Cél | Útmutató |
| --- | --- |
| Rádiózás, kedvencek, látvány, gyakori hibák | [Használat](docs/hasznalat.md) |
| Kicsomagolás, GitHub, CI, verzióváltás, Drive | [Közzététel](docs/kiadas.md) |
| Fordítás Linuxon, tesztek, saját aláírás | [Fejlesztés](docs/fejlesztes.md) |
| Fájlok, hangút, animáció, állomáslista | [Műszaki leírás](docs/mukodes.md) |
| Engedélyek, külső kapcsolatok és adattárolás | [Adatkezelés](PRIVACY.md) |
| Tesztelt funkciók és telefonos ellenőrzőlista | [Ellenőrzés](docs/teszteles.md) |
| Kiadások | [Változásnapló](CHANGELOG.md) |

## Gyorsindítás fejlesztőknek

A [fejlesztői környezet](docs/fejlesztes.md) előkészítése után a projekt gyökeréből futtasd a következőket.

```bash
bash build.sh
bash scripts/web.sh
npm ci
npx playwright install chromium
bash scripts/test.sh
```

A helyi APK és a webes csomag (`out/web/`) az `out/` könyvtárba kerül. A mellékelt kiadás aláírókulcsa magánadat, a ZIP nem tartalmazza. A fejlesztői APK külön kulccsal készül, így a mellékelt kiadásra közvetlenül nem telepíthető rá.

## Felhasználás

A csomaghoz nincs kiválasztva nyílt forráskódú licenc. A nyilvános közzététel előtt a jogosult döntsön a felhasználási feltételekről. A rádiók műsorai és a képernyőképen látható mintaadatok külön kezelendők. A csomag hangfelvételt nem tartalmaz.
