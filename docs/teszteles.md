# 0.1.3 ellenőrzési jegyzőkönyv

[← Kezdőlap](../README.md)

## Helyi próbák

| Próba | Eredmény |
| --- | --- |
| Fordítás Android 34, ECJ 3.37.0 és Java 21 környezetben | Sikeres. A fordító elavult API-kra figyelmeztet, többek között a teljes képernyő, a hangfókusz és az aláírás API-jánál. |
| Új helyi fordítás és mellékelt APK | A classes.dex SHA-256 lenyomata egyezik. A helyi kulcs eltér, így a teljes aláírt APK lenyomata más. |
| IcyTest | UTF-8 és Windows-1250, üres blokk átugrása, ékezetes karakter és aposztróf sikeres. |
| ReleaseTest | Szimulált Drive-listákon helyes sorrend, azonos verzió és ZIP kihagyása. |
| test.cjs | Chromium és szimulált Android-híd. Négy másodperces váltás, visszatérés, régi cím elvetése, 20 különböző állat, mutatványok, rajongó, lassú és gyors impulzusok sikeresek. |

Az előnézeti képek a tesztben beállított mintaadatokat mutatják. A teszt közvetlenül is meghívja az animációs függvényeket. Valódi Android-készüléken, élő streammel, teljes Drive-frissítéssel vagy a GitHub távoli futtatóján nem történt ellenőrzés.

## Az eredeti telepítő azonosítása

```bash
(cd release && sha256sum -c SHA256SUMS)
"$ANDROID_HOME/build-tools/34.0.0/apksigner" verify --verbose --print-certs release/Giraffe-Live-Stage-0.1.3.apk
```

- APK SHA-256 • `c8a4b49917fb95f8bead2547c05fb0d8f12a737f2cde94844bb46ae662eb2a6c`
- Aláíró tanúsítvány SHA-256 • `2fdcaaa8dbf167eec5dd58453e3d4ecbb6c0d85bec61e4e1271a1183b7e4d669`
- classes.dex SHA-256 • `8befc0fbb15a5d90ea3c6abef2c8557cc6b8c56085443906dbc39c1f7abbb933`

## 0.1.4+ kiadói aláírás (új kulcstár)

A `0.1.3` eredeti aláíró kulcstárának jelszava elveszett, ezért a `0.1.4` kiadástól új tartós kiadói kulcs (`giraffe-release`) van használatban:

- Aláíró tanúsítvány SHA-256 • `1db81a5522114d5c0eed3c72cff02741e94ac0789eb59cd2dacf7b8a70decdc6`
- Megjegyzés: `0.1.3`-ról történő frissítéskor az aláírás-ellenőrzés miatt a korábbi `0.1.3` alkalmazást egyszer kézzel el kell távolítani; `0.1.4`-től felfelé a beépített Drive-frissítés újra közvetlenül működik.

## Készülékes ellenőrzés kiadás előtt

- [ ] Tiszta telepítés, majd azonos aláírással frissítés előző verzióról. Kedvencek és saját adók maradjanak meg.
- [ ] Indítás internet nélkül. A beépített adók listája és a helyi fájlválasztó legyen elérhető.
- [ ] HTTPS és HTTP adó, hibás első cím, minden cím hibás, majd újraválasztás.
- [ ] Adóváltás hosszú ékezetes címmel és metaadat nélküli állomásra. A korábbi cím tűnjön el.
- [ ] Hangreakció elutasítva, majd engedélyezve. Próbálj halk és erős zenét, lassú és gyors tempót.
- [ ] Képernyőfordítás mindkét irányba, visszatérés érintéssel és a rendszer Vissza gombjával. A zene maradjon hallható.
- [ ] Stúdió, Szünet, új banda, állat és feldobott rajongó. Ellenőrizd a rajzolást kis és széles kijelzőn.
- [ ] Hívás vagy másik lejátszó miatti hangfókuszvesztés és visszatérés.
- [ ] Elkülönített tesztmappában azonos, régebbi és újabb APK. Hibás aláírás vagy csomagnév esetén a telepítő ne induljon el.
- [ ] Frissítés elhalasztása, megszakadt letöltés, telepítési engedély elutasítása és jóváhagyása.

Hibajelzéshez add meg a verziót, készüléket, Android- és WebView-verziót, az adó nevét, a lépéseket, a várt és a tapasztalt eredményt. A naplóból távolítsd el a személyes adatokat és hitelesítő paramétereket.
