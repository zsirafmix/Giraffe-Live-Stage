# Használati útmutató

[← Kezdőlap](../README.md)

## Első indítás

1. A `release` könyvtárban lévő APK-t másold a telefonra. Nyisd meg a fájlkezelőből. Ha az Android kéri, a telepítéshez használt alkalmazás számára engedélyezd ezt a forrást.
2. Válassz egy adót a **Rock** vagy az **Összes** fülön. A keresés az adónévben és a műfaji címkékben is működik, ékezet nélkül is.
3. Amikor a kapcsolat létrejött, a **Koncert** nézet négy másodperc múlva fekvő állásba vált. Ha közben a listán dolgozol, a visszaszámlálás megszakadhat. A színpadra koppintva azonnal válthatsz.
4. A **Rádiók** gombbal, a színpad megérintésével vagy a rendszer Vissza gombjával visszatérhetsz a listához. Az adás tovább szól. A négyzet gomb megállítja a lejátszást.

## Kezelőszervek

| Vezérlő | Működés |
| --- | --- |
| ☆ / ★ | Az adó nevét hozzáadja a helyi kedvencekhez vagy eltávolítja onnan. |
| ❮ / ❯ | Az éppen szűrt listában lép, a végén körbefordul. |
| + URL | Közvetlen HTTP vagy HTTPS hangfolyamot és egy nevet kér. Saját adóhoz lehetőleg HTTPS-címet használj. |
| Fájl | Az Android fájlválasztójában megnyitott hangfájlt játssza le. A kijelzőn a fájlnév jelenik meg. |
| Új banda | Új külsőt sorsol a zenészeknek. Legalább egy hosszú hajú figura marad. |
| Koncert / Stúdió / Szünet | Zenekar, pultos nézet vagy pihenő jelenet. A Szünet a látványt váltja, a hanghoz a leállítás gomb kell. |
| Hangreakció | Engedélyt kér a lejátszó hangjának elemzéséhez. Enélkül a műfaji címkék alapján választ tempót. |
| Drive ↗ | Külső alkalmazásban nyitja meg a megosztott mappát. |
| Frissítés keresése | Lekéri a mappalistát, és megfelelő új verzió esetén letöltést ajánl. |

![A feldobott rajongó jelenete tesztlejátszás közben](images/kick.png)

## Ha valami nem működik

- **Nincs hang.** Próbálj ki másik adót, majd helyi fájlt. Egy adóhoz több végpont tartozhat. Hibánál az app sorban próbálkozik, a várakozás címenként akár 16 másodperc is lehet. A webes rádióoldal címe önmagában rendszerint nem játszható le.
- **Hiányzik vagy késik a cím.** Az ICY adatra épülő kijelzés csak az adó által közölt szöveget ismeri. Metaadat nélkül „Élő adás” jelenik meg. Nincs hangminta alapú dalazonosítás.
- **Nem ugrálnak a figurák.** Kapcsold be a Hangreakciót, válassz Koncert módot, és próbálj szabályos, erős ütemű zenét. A gyors ritmus felismerése több egymást követő ütemet igényel.
- **Üres képernyő.** Ellenőrizd a rendszer WebView összetevőjét. Az alkalmazás modern JavaScript-funkciókat használ.
- **Nem települ a frissítés.** Ellenőrizd a verziót, az aláírást és a telepítési engedélyt. A törlés a kedvenceket és a saját adókat is eltávolítja. A fejlesztői példányt inkább külön tesztkészüléken próbáld.
- **Másik alkalmazás hangot kér.** Hangfókuszvesztéskor a lejátszás leállhat. A háttérben nincs állandó lejátszószolgáltatás.
