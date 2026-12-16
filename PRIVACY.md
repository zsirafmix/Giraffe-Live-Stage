# Adatkezelés és engedélyek • 0.1.3

[← Kezdőlap](README.md)

A leírás a mellékelt forrás működését foglalja össze.

| Engedély | Használat |
| --- | --- |
| INTERNET | Rádiófolyamok, dalcímek, Drive-lista és választott frissítés |
| MODIFY_AUDIO_SETTINGS | Android hangrendszer és lejátszási hanghatások |
| RECORD_AUDIO | A saját MediaPlayer munkamenet Visualizer elemzése. Elutasítás után is használható az app. |
| REQUEST_INSTALL_PACKAGES | A felhasználó által elfogadott frissítés átadása az Android telepítőjének |

A Hangreakció a lejátszó jelének szintjét és frekvenciaadatait elemzi. A forrás nem ment hangfelvételt és nem küld elemzési mintát külső azonosító szolgáltatáshoz. A fájlválasztó a felhasználó által kijelölt helyi fájl URI-ját adja át a lejátszónak.

A kedvencek nevei a `fav`, a saját adók nevei és címei az `extra` WebView localStorage kulcsban maradnak. A saját URL-ekbe ne írj jelszót vagy titkos hozzáférési adatot. Az alkalmazás adatainak törlésével a helyi beállítások elvesznek. A frissítés ideiglenes fájlja az app gyorsítótárában található. A tartalomszolgáltató kizárólag az update.apk olvasását támogatja, jogosultságát a telepítő ideiglenesen kapja meg.

Az app induláskor lekéri a Google Drive mappalistáját. A kiválasztott állomás szervere a lejátszáshoz és külön a címlekéréshez is kapcsolatot kap. A hálózati végpontok láthatják a kliens IP-címét és a kérés szokásos technikai adatait. A katalógus beépített, indításkor a Radio Browser szolgáltatástól nem kér új listát. Néhány adó csak titkosítatlan HTTP-t használ, ezért az alkalmazás engedélyezi ezt a forgalmat. A frissítési útvonal HTTPS-t használ.

A ZIP tartalmazza a Drive-mappa azonosítóját és a beépített adók URL-jeit. A megosztott frissítési mappában csak közzétételre szánt fájlokat tarts. A fejlesztői kulcsokat, nyers naplókat és jelszavakat ne töltsd fel.
