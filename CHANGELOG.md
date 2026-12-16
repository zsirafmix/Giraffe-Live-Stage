# Változásnapló

[← Kezdőlap](README.md)

## 0.2.0 • versionCode 11

- Stúdióóra javítása: Androidon a rendszeróra közvetlen lekérdezése (`Native.localTime()`), így a digitális óra mindig a pontos helyi időt mutatja.
- Négy tematikus koncertszínpad-háttér (`stage_bg.jpg`, `stage_bg_electro.jpg`, `stage_bg_club.jpg`, `stage_bg_fest.jpg`), amelyek maximum 3 dalonként váltanak az aktuális zenei stílushoz igazodva.
- Eltávolítva az esemény-felirat szövege („Zsiráf-füles rajongók!” és a többi szöveges eseménycímke).
- Az átszaladó állatokat néha (ritkán, humorosan) az egyik zenekari tag kirúgja a képből.

## 0.1.9 • versionCode 10

- Megbízhatóbb androidos beszédfelismerés (`Main.java` 30 képkockás / 20 Hz-es gyűrűpufferes `speechProb()` detektor, csúcs-válogatott formáns-energia hígítás nélkül, `32–92 Hz` szub-basszus és beszédadó-prior).
- Az „Összes” fül betűrendbe (A–Z) rendezi mind a 350 adót, így HY320 projektoron és mobilon is azonnal megjelennek a nem rock adók a lista elején.

## 0.1.8 • versionCode 9

- Új, műfajokhoz igazodó 16:9-es professzionális virtuális koncertszínpad háttérkép (`assets/stage_bg.jpg`, központi LED-falon a `GIRAFFE LIVE STAGE RADIO` felirattal, toronyhangfalakkal, füsttel és reflektorfényekkel).
- Koncert közben eltávolítva a jobb oldali esemény-megjegyzések címkéje.
- A felső információs sávban már kizárólag a rádió neve és az aktuális dal címe jelenik meg.

## 0.1.7 • versionCode 8

- HY320 és régebbi AOSP WebView (< Chrome 86) javítás: az `Element.replaceChildren()` és `.append()` eltávolítva a rádiólista rajzolásából, így minden projektoron betölt a 350 adós lista és elindítható a zene; biztonságos `localStorage` kezelés (`try/catch`), késleltetett `bands.js` betöltés, `setDatabaseEnabled(true)` és teljes képernyőből kilépő távirányító `OK/DPAD_CENTER` gomb.

## 0.1.6 • versionCode 7

- Androidos `Visualizer` beszédfelismerés javítása: `SCALING_MODE_AS_PLAYED` + lassú (kb. 4 mp-es) hangerő-követő erősítés (`slowPeak`/`volGain`), így a beszédszünetek dinamikája megmarad; a `bass` sáv 35–105 Hz-re szűkítve (a férfi ének-/beszédhang alapfrekvenciája már nem számít basszusnak), zérusátmenet hiszterézis (`|s| > 2`), valamint rádiós beszédszünet-felismerés (`rMinRatio`) az `audio.js`-ben.

## 0.1.5 • versionCode 6

- Androidos beszédfelismerés és stúdióváltás javítása: automatikus `RECORD_AUDIO` engedélykérés indításkor, frekvenciasáv- és dB-skálázott FFT-elemzés a `Visualizer`-ben, valamint halk hangerőre és hardveresen megkerült TV/projektor hangútra (`signalActive`) szabott tartalék váltás.
- Android TV és széles körű projektor-támogatás (`minSdkVersion 23` / Android 6.0+): `LEANBACK_LAUNCHER` + tévés banner (`banner.png`), mikrofon/érintőkijelző nélküli eszközök engedélyezése, automatikus projektor/kis RAM profil, D-pad fókuszkeretek, távirányító médiagombok és régi WebView (`?.` nélküli) kompatibilitás.

## 0.1.4 • versionCode 5

- Automatikus valós idejű beszéd-, ének-, zene-, reklám- és csendfelismerés (5 mp beszéd után rádióstúdió, 3 mp zene után koncert).
- Teljesen animált rádióstúdió `GIRAFFE LIVE STAGE RADIO` neonfelirattal, két műsorvezetővel, kávézással, VU-mérőkkel, órával és `ON AIR` lámpával.
- 24 zenei stílus (Heavy/Thrash/Black metal, Hard rock, Punk, Grunge, Rock and roll, Blues, Jazz, Country, Reggae, Pop, Disco, Hip-Hop, Techno, Trance, DnB, Synthpop, Klasszikus, Magyar népzene, Mulatós, Latin, Ska, Akusztikus), vegyes nemű zenészek és új hangszerek.
- 7 809 fős ellenőrzött zenekari adatbázis (1 728 magyar), ID3-olvasó, GitHub-frissítés újratelepítés nélkül.
- Csontvázas 2-csontos IK animáció, 315 egyedi mozgás, 32 közös koreográfia, 105 humoros esemény, előadóváltási átmenet és Wanbo Dali 1 projektor mód.
- Párhuzamos webes kiadás (GitHub Pages).

## 0.1.3 • versionCode 4

- Indításkori és kézi Google Drive-frissítéskeresés, APK-ellenőrzés és Android-telepítő.
- A közönség feldob egy rajongót, akit az énekes kirúg a képből.
- A GitHub-csomag kiegészíti a kiadást magyar leírásokkal, külön helyi fordítással, tesztindítóval és CI-beállítással. A mellékelt APK az eredeti 0.1.3.

## 0.1.2 • versionCode 3

- Hosszú hajú figurák, fejrázás, térdcsúszás, dupla szaltó és húszféle állat.
- „oli” felirat a dobon, rádiónév, ICY-dalcím és helyi fájlnév a kijelzőn.

## 0.1.1 • versionCode 2

- Automatikus fekvő koncertnézet, visszalépés a rádiólistához.
- Oldalirányú mozgás, ritmusbecslés, ugrások és szaltók.

## 0.1.0 • versionCode 1

- Magyar rádiókatalógus, kedvencek, saját URL-ek és helyi hanglejátszás.
- Rajzolt zenekar, hangreakció, stúdió és pihenő nézet.
