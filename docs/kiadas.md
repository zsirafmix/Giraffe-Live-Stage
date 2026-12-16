# GitHub és frissítések

[← Kezdőlap](../README.md)

## A tároló első feltöltése

1. Csomagold ki az archívumot. Lépj a `Giraffe-Live-Stage` könyvtárba, ahol a README.md és az AndroidManifest.xml található.
2. GitHubon hozz létre üres tárolót. Hagyd ki az automatikus README, .gitignore és licenc létrehozását. A láthatóságról külön dönts. A kód tartalmazza a Drive-mappa azonosítóját és a rádiók címeit.
3. A következő parancsokat a kicsomagolt projekt gyökeréből futtasd. A `FELHASZNALO` helyére a GitHub-fiók vagy szervezet neve kerüljön. A Git hitelesítését előzetesen állítsd be.

```bash
git init -b main
git add .
git diff --cached --stat
git ls-files .github .gitignore .gitattributes release
git commit -m "Giraffe Live Stage 0.1.3 – Android tesztkiadás"
git remote add origin https://github.com/FELHASZNALO/Giraffe-Live-Stage.git
git push -u origin main
```

A `git add .` a rejtett munkafolyamatot is hozzáadja. Feltöltés előtt ellenőrizd a fájllistát. Jelszó, privát kulcs, hozzáférési token és személyes konfiguráció ne szerepeljen benne. Meglévő tárolónál klónozd a projektet, külön ágon másold be a fájlokat, és ellenőrizd az eltéréseket. A kész ZIP önmagában történő feltöltése nem bontja ki a projektet.

## Automatizmus

A `.github/workflows/check.yml` push, pull request és kézi indítás esetén tesztel és helyi kulccsal fordít. A futás a GitHub Actions fülön követhető. A munkafolyamat olvasási jogosultságot használ, és hét napra menti a tesztképeket és a fejlesztői APK-t. A kulcs futásonként változhat. Ez a folyamat nem publikál kiadást, és a Drive-mappába sem ír.

## Új kiadás mintája

A következő példa a 0.1.4-es verziót mutatja. Ezt a verziót a csomag nem tartalmazza.

1. Az AndroidManifest.xml fájlban növeld a `versionCode` értékét 4-ről 5-re és a `versionName` értékét 0.1.4-re. Az assets/index.html frissítésgombján írd át a látható verziót. A csomagazonosító maradjon változatlan.
2. Frissítsd a CHANGELOG.md és README.md fájlokat. Futtasd a [teszteket és a megfelelő kulcsú fordítást](fejlesztes.md).
3. Az apksigner tanúsítványának SHA-256 lenyomatát vesd össze a [tesztjegyzőkönyvvel](teszteles.md). Telepítsd egy korábbi kiadás fölé tesztkészüléken, és ellenőrizd, hogy a kedvencek megmaradtak.
4. Másold az ellenőrzött fájlt a release könyvtárba. Az ellenőrzőösszegeket a következőképpen frissítsd.

```bash
cp out/Giraffe-Live-Stage-0.1.4.apk release/
(cd release && sha256sum *.apk > SHA256SUMS && sha256sum -c SHA256SUMS)
git add AndroidManifest.xml assets/index.html release README.md CHANGELOG.md
git diff --cached --stat
```

A többi módosított forrásfájlt is add a kiadási commithoz. A sikeres tesztek és a commit után a megfelelő verzióra mutató `v0.1.4` címkével létrehozhatsz GitHub Release-t. Csatold a kiadási APK-t és a SHA256SUMS fájlt.

## Mit lát az alkalmazás?

A 0.1.3 a [beállított Drive-mappát](https://drive.google.com/drive/folders/1KrjDb_JHh0TMeqa_91IJ4MFf9-EF9jJM) vizsgálja. A GitHub Release közzététele önmagában nem értesíti az appot. A frissítéshez helyezd az eredeti nevű `Giraffe-Live-Stage-0.1.4.apk` fájlt a mappa gyökerébe. Bejelentkezés nélkül is láthatónak és letölthetőnek kell lennie. Kerüld az azonos nevű másolatokat. A ZIP és a `-local.apk` végződés kimarad.

Az app a Drive HTML-listájából próbál verziót és fájlazonosítót kinyerni. A három számot egymás után hasonlítja össze, így a 0.1.10 újabb a 0.1.9-nél. A lista felső mérethatára 5 000 000 bájt, a letöltésé 64 000 000 bájt. A Drive HTML-formátumának változása, lapozás, letöltési korlátozás vagy bejelentkezés megszakíthatja a folyamatot. Sikertelen automatikus kereséskor a kézi gombbal kérhetsz visszajelzést.

A telepítés előtt a csomagnévnek, a fájlnévben szereplő verziónak és az aláírásnak egyeznie kell, a versionCode értékének pedig nőnie kell. A végleges telepítést az Android kezeli, felhasználói jóváhagyással. A mappa cseréjekor a `src/Release.java` FOLDER értékét és a `src/Main.java` drive() hivatkozását is módosítani kell. A korábbi telepítések a régi mappát használják a váltó kiadás telepítéséig.
